package mx.edu.utez.reportaya.service;

import jakarta.persistence.criteria.Predicate;
import lombok.RequiredArgsConstructor;
import mx.edu.utez.reportaya.dto.CambioEstadoRequest;
import mx.edu.utez.reportaya.dto.EstadisticasResponse;
import mx.edu.utez.reportaya.dto.HistorialResponse;
import mx.edu.utez.reportaya.dto.MunicipioResponse;
import mx.edu.utez.reportaya.dto.PaginaResponse;
import mx.edu.utez.reportaya.dto.ReporteResponse;
import mx.edu.utez.reportaya.entity.*;
import mx.edu.utez.reportaya.exception.ApiException;
import mx.edu.utez.reportaya.repository.HistorialEstadoRepository;
import mx.edu.utez.reportaya.repository.ReporteRepository;
import mx.edu.utez.reportaya.repository.TipoIncidenciaRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class MunicipioService {

    private static final int TAMANIO_MAXIMO = 50;

    private final ReporteRepository reporteRepository;
    private final HistorialEstadoRepository historialRepository;
    private final UsuarioActualService usuarioActualService;
    private final TipoIncidenciaRepository tipoRepository;
    private final AlcanceMunicipal alcance;
    private final CatalogoMunicipiosService municipios;
    private final FotoService fotoService;
    private final NotificacionService notificaciones;

    /**
     * Tabla paginada del panel. Todos los filtros son opcionales.
     * orden: "votos" (por defecto, más prioritarios primero) o "fecha" (más recientes primero).
     * municipioId: solo lo usa el SuperAdmin; una cuenta MUNICIPIO siempre ve el suyo.
     */
    @Transactional(readOnly = true)
    public PaginaResponse<ReporteResponse> listar(Long municipioId, boolean soloReasignacion, String tipo, EstadoReporte estado,
                                                  LocalDate desde, LocalDate hasta, String q,
                                                  String orden, int page, int size) {
        Long municipio = alcance.municipioPara(usuarioActualService.obtener(), municipioId);
        if (desde != null && hasta != null && desde.isAfter(hasta)) {
            throw ApiException.peticionInvalida("La fecha 'desde' no puede ser posterior a 'hasta'");
        }

        Sort sort = "fecha".equalsIgnoreCase(orden)
                ? Sort.by(Sort.Order.desc("fechaCreacion"))
                : Sort.by(Sort.Order.desc("totalVotos"), Sort.Order.desc("fechaCreacion"));

        int tamanio = Math.min(Math.max(size, 1), TAMANIO_MAXIMO);
        Pageable pageable = PageRequest.of(Math.max(page, 0), tamanio, sort);

        Specification<Reporte> spec = (root, query, cb) -> {
            List<Predicate> filtros = new ArrayList<>();
            if (municipio != null) {
                filtros.add(cb.equal(root.get("municipio").get("id"), municipio));
            }
            if (soloReasignacion) {
                filtros.add(cb.isTrue(root.get("reasignacionSolicitada")));
            }
            if (tipo != null && !tipo.isBlank()) {
                filtros.add(cb.equal(root.get("tipo"), tipo));
            }
            if (estado != null) {
                filtros.add(cb.equal(root.get("estado"), estado));
            }
            if (desde != null) {
                filtros.add(cb.greaterThanOrEqualTo(root.<LocalDateTime>get("fechaCreacion"), desde.atStartOfDay()));
            }
            if (hasta != null) {
                filtros.add(cb.lessThan(root.<LocalDateTime>get("fechaCreacion"), hasta.plusDays(1).atStartOfDay()));
            }
            if (q != null && !q.isBlank()) {
                String patron = "%" + q.trim().toLowerCase() + "%";
                filtros.add(cb.like(cb.lower(root.<String>get("direccion")), patron));
            }
            return cb.and(filtros.toArray(new Predicate[0]));
        };

        Page<ReporteResponse> resultado = reporteRepository.findAll(spec, pageable)
                .map(r -> ReporteResponse.from(r, null, false));
        return PaginaResponse.from(resultado);
    }

    /**
     * Cambia el estado de un reporte y guarda el movimiento en el historial.
     * Reglas: comentario obligatorio, el estado solo avanza y un RESUELTO ya no cambia.
     */
    @Transactional
    public HistorialResponse cambiarEstado(Long reporteId, CambioEstadoRequest req) {
        Usuario municipio = usuarioActualService.obtener();
        Reporte r = reporteRepository.findById(reporteId)
                .orElseThrow(() -> ApiException.noEncontrado("El reporte no existe"));
        alcance.verificar(municipio, r);

        EstadoReporte anterior = r.getEstado();
        if (anterior == EstadoReporte.RESUELTO) {
            throw ApiException.peticionInvalida("Un reporte RESUELTO ya no puede cambiar de estado");
        }
        if (anterior == req.estadoNuevo()) {
            throw ApiException.peticionInvalida("El reporte ya se encuentra en estado " + anterior);
        }
        // El flujo solo avanza: PENDIENTE → EN_PROCESO → RESUELTO
        if (req.estadoNuevo().ordinal() < anterior.ordinal()) {
            throw ApiException.peticionInvalida("Un reporte no puede regresar a un estado anterior");
        }
        // Para resolver hay que dejar evidencia del trabajo terminado
        if (req.estadoNuevo() == EstadoReporte.RESUELTO && fotoService.fotosDelArreglo(r.getId()) == 0) {
            throw ApiException.peticionInvalida("Sube al menos una foto del trabajo terminado antes de marcarlo como resuelto");
        }

        LocalDateTime ahora = LocalDateTime.now();
        r.setEstado(req.estadoNuevo());
        r.setFechaActualizacion(ahora);

        HistorialEstado h = new HistorialEstado();
        h.setReporte(r);
        h.setEstadoAnterior(anterior);
        h.setEstadoNuevo(req.estadoNuevo());
        h.setComentario(req.comentario().trim());
        h.setFecha(ahora);
        h.setUsuario(municipio);
        h.setTipo(TipoMovimiento.CAMBIO_ESTADO);
        if (req.estadoNuevo() == EstadoReporte.RESUELTO) {
            r.setCalificacion(null);
        }

        // Aviso para el vecino que lo reportó
        String lugar = (r.getMunicipio() == null ? "" : " en " + r.getMunicipio().getNombre()) + " (" + r.getDireccion() + ")";
        String aviso = req.estadoNuevo() == EstadoReporte.RESUELTO
                ? "Tu reporte" + lugar + " se marcó como resuelto: " + h.getComentario() + " ¿Quedó bien? Califica la solución."
                : "Tu reporte" + lugar + " pasó a En proceso: " + h.getComentario();
        notificaciones.avisar(r.getUsuario(), r, aviso);

        return HistorialResponse.from(historialRepository.save(h));
    }

    @Transactional(readOnly = true)
    public EstadisticasResponse estadisticas(Long municipioId) {
        Long municipio = alcance.municipioPara(usuarioActualService.obtener(), municipioId);
        Map<String, Long> porTipo = new LinkedHashMap<>();
        for (TipoIncidencia t : tipoRepository.findAllByOrderByNombreAsc()) {
            porTipo.put(t.getCodigo(), contar(municipio, "tipo", t.getCodigo()));
        }
        return new EstadisticasResponse(
                contar(municipio, null, null),
                contar(municipio, "estado", EstadoReporte.PENDIENTE),
                contar(municipio, "estado", EstadoReporte.EN_PROCESO),
                contar(municipio, "estado", EstadoReporte.RESUELTO),
                porTipo,
                municipio == null ? null : MunicipioResponse.from(municipios.buscar(municipio))
        );
    }

    // Cuenta reportes del municipio (o de todos) con un filtro opcional campo = valor
    private long contar(Long municipio, String campo, Object valor) {
        Specification<Reporte> spec = (root, query, cb) -> {
            List<Predicate> filtros = new ArrayList<>();
            if (municipio != null) filtros.add(cb.equal(root.get("municipio").get("id"), municipio));
            if (campo != null) filtros.add(cb.equal(root.get(campo), valor));
            return cb.and(filtros.toArray(new Predicate[0]));
        };
        return reporteRepository.count(spec);
    }
}
