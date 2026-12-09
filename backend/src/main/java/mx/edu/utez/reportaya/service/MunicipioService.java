package mx.edu.utez.reportaya.service;

import jakarta.persistence.criteria.Predicate;
import lombok.RequiredArgsConstructor;
import mx.edu.utez.reportaya.dto.CambioEstadoRequest;
import mx.edu.utez.reportaya.dto.EstadisticasResponse;
import mx.edu.utez.reportaya.dto.HistorialResponse;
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

    /**
     * Tabla paginada del panel. Todos los filtros son opcionales.
     * orden: "votos" (por defecto, más prioritarios primero) o "fecha" (más recientes primero).
     */
    @Transactional(readOnly = true)
    public PaginaResponse<ReporteResponse> listar(String tipo, EstadoReporte estado,
                                                  LocalDate desde, LocalDate hasta, String q,
                                                  String orden, int page, int size) {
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

        return HistorialResponse.from(historialRepository.save(h));
    }

    @Transactional(readOnly = true)
    public EstadisticasResponse estadisticas() {
        Map<String, Long> porTipo = new LinkedHashMap<>();
        for (TipoIncidencia t : tipoRepository.findAllByOrderByNombreAsc()) {
            porTipo.put(t.getCodigo(), reporteRepository.countByTipo(t.getCodigo()));
        }
        return new EstadisticasResponse(
                reporteRepository.count(),
                reporteRepository.countByEstado(EstadoReporte.PENDIENTE),
                reporteRepository.countByEstado(EstadoReporte.EN_PROCESO),
                reporteRepository.countByEstado(EstadoReporte.RESUELTO),
                porTipo
        );
    }
}
