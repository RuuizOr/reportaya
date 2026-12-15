package mx.edu.utez.reportaya.service;

import lombok.RequiredArgsConstructor;
import mx.edu.utez.reportaya.dto.CalificacionRequest;
import mx.edu.utez.reportaya.dto.ReasignacionRequest;
import mx.edu.utez.reportaya.dto.ReporteResponse;
import mx.edu.utez.reportaya.dto.SolicitudReasignacionRequest;
import mx.edu.utez.reportaya.entity.*;
import mx.edu.utez.reportaya.exception.ApiException;
import mx.edu.utez.reportaya.repository.FotoReporteRepository;
import mx.edu.utez.reportaya.repository.HistorialEstadoRepository;
import mx.edu.utez.reportaya.repository.ReporteRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;

/**
 * Lo que pasa con un reporte además de sus cambios de estado:
 * - El municipio dice que no le corresponde y el SuperAdmin lo reasigna (o descarta la solicitud).
 * - El vecino califica la solución; si no quedó bien, el reporte se reabre.
 * Todo queda en el historial y genera avisos.
 */
@Service
@RequiredArgsConstructor
public class SeguimientoService {

    private final ReporteRepository reporteRepository;
    private final HistorialEstadoRepository historialRepository;
    private final FotoReporteRepository fotoRepository;
    private final UsuarioActualService usuarioActualService;
    private final AlcanceMunicipal alcance;
    private final CatalogoMunicipiosService municipios;
    private final NotificacionService notificaciones;

    // ===== Reasignación =====

    @Transactional
    public ReporteResponse solicitarReasignacion(Long reporteId, SolicitudReasignacionRequest req) {
        Usuario actual = usuarioActualService.obtener();
        Reporte r = buscar(reporteId);
        alcance.verificar(actual, r);
        if (r.getEstado() == EstadoReporte.RESUELTO) {
            throw ApiException.peticionInvalida("Un reporte resuelto ya no se puede reasignar");
        }
        r.setReasignacionSolicitada(true);
        r.setMotivoReasignacion(req.motivo().trim());
        notificaciones.avisarSuperAdmins(r, nombreMunicipio(r) + " dice que el reporte #" + r.getId()
                + " (" + r.getDireccion() + ") no le corresponde: " + r.getMotivoReasignacion());
        return ReporteResponse.from(r, actual.getId(), false);
    }

    @Transactional
    public ReporteResponse reasignar(Long reporteId, ReasignacionRequest req) {
        Usuario actual = usuarioActualService.obtener();
        Reporte r = buscar(reporteId);
        if (r.getEstado() == EstadoReporte.RESUELTO) {
            throw ApiException.peticionInvalida("Un reporte resuelto ya no se puede reasignar");
        }
        Municipio destino = municipios.buscar(req.municipioId());
        if (r.getMunicipio() != null && r.getMunicipio().getId().equals(destino.getId())) {
            throw ApiException.peticionInvalida("El reporte ya pertenece a " + destino.getNombre());
        }
        String origen = nombreMunicipio(r);
        String comentario = req.comentario() == null || req.comentario().isBlank() ? "" : " " + req.comentario().trim();
        r.setMunicipio(destino);
        r.setReasignacionSolicitada(false);
        r.setMotivoReasignacion(null);
        r.setFechaActualizacion(LocalDateTime.now());

        historial(r, actual, TipoMovimiento.REASIGNACION, r.getEstado(), r.getEstado(),
                "Se pasó de " + origen + " a " + destino.getNombre() + "." + comentario);
        notificaciones.avisar(r.getUsuario(), r, "Tu reporte (" + r.getDireccion() + ") ahora lo atiende el municipio de "
                + destino.getNombre() + ".");
        notificaciones.avisarMunicipio(r, "Te asignaron el reporte #" + r.getId() + " (" + r.getDireccion()
                + "), que antes era de " + origen + ".");
        return ReporteResponse.from(r, actual.getId(), false);
    }

    @Transactional
    public ReporteResponse descartarSolicitud(Long reporteId) {
        Usuario actual = usuarioActualService.obtener();
        Reporte r = buscar(reporteId);
        if (!Boolean.TRUE.equals(r.getReasignacionSolicitada())) {
            throw ApiException.peticionInvalida("Ese reporte no tiene una solicitud de reasignación");
        }
        r.setReasignacionSolicitada(false);
        r.setMotivoReasignacion(null);
        notificaciones.avisarMunicipio(r, "El administrador revisó el reporte #" + r.getId() + " (" + r.getDireccion()
                + ") y confirmó que sí le corresponde a tu municipio.");
        return ReporteResponse.from(r, actual.getId(), false);
    }

    // ===== Calificación del vecino =====

    @Transactional
    public ReporteResponse calificar(Long reporteId, CalificacionRequest req) {
        Usuario actual = usuarioActualService.obtener();
        Reporte r = buscar(reporteId);
        if (!r.getUsuario().getId().equals(actual.getId())) {
            throw ApiException.prohibido("Solo quien hizo el reporte puede calificar la solución");
        }
        if (r.getEstado() != EstadoReporte.RESUELTO) {
            throw ApiException.peticionInvalida("Solo se califica un reporte resuelto");
        }
        if (r.getCalificacion() != null) {
            throw ApiException.conflicto("Ya calificaste esta solución");
        }
        String comentario = req.comentario() == null ? "" : req.comentario().trim();

        if (req.quedoBien()) {
            r.setCalificacion("POSITIVA");
            historial(r, actual, TipoMovimiento.CALIFICACION, EstadoReporte.RESUELTO, EstadoReporte.RESUELTO,
                    comentario.isEmpty() ? "El vecino confirmó que quedó bien." : "El vecino confirmó que quedó bien: " + comentario);
            notificaciones.avisarMunicipio(r, "El vecino confirmó que el arreglo del reporte #" + r.getId()
                    + " (" + r.getDireccion() + ") quedó bien.");
        } else {
            if (comentario.isEmpty()) {
                throw ApiException.peticionInvalida("Cuéntanos qué no quedó bien para que el municipio lo revise");
            }
            // Se reabre: vuelve a pendiente y las fotos del arreglo rechazado se guardan como "intento anterior"
            r.setEstado(EstadoReporte.PENDIENTE);
            r.setCalificacion(null);
            r.setVecesReabierto((r.getVecesReabierto() == null ? 0 : r.getVecesReabierto()) + 1);
            r.setFechaActualizacion(LocalDateTime.now());
            fotoRepository.cambiarEtapa(r.getId(), EtapaFoto.DESPUES, EtapaFoto.DESPUES_ANTERIOR);
            historial(r, actual, TipoMovimiento.REAPERTURA, EstadoReporte.RESUELTO, EstadoReporte.PENDIENTE,
                    "El vecino indicó que no quedó bien: " + comentario);
            notificaciones.avisarMunicipio(r, "Se reabrió el reporte #" + r.getId() + " (" + r.getDireccion()
                    + "): el vecino dice que no quedó bien. " + comentario);
        }
        return ReporteResponse.from(r, actual.getId(), false);
    }

    private void historial(Reporte r, Usuario quien, TipoMovimiento tipo, EstadoReporte antes, EstadoReporte despues,
                           String comentario) {
        HistorialEstado h = new HistorialEstado();
        h.setReporte(r);
        h.setTipo(tipo);
        h.setEstadoAnterior(antes);
        h.setEstadoNuevo(despues);
        h.setComentario(comentario.length() > 500 ? comentario.substring(0, 497) + "..." : comentario);
        h.setFecha(LocalDateTime.now());
        h.setUsuario(quien);
        historialRepository.save(h);
    }

    private Reporte buscar(Long id) {
        return reporteRepository.findWithUsuarioById(id)
                .orElseThrow(() -> ApiException.noEncontrado("El reporte no existe"));
    }

    private static String nombreMunicipio(Reporte r) {
        return r.getMunicipio() == null ? "Sin municipio" : r.getMunicipio().getNombre();
    }
}
