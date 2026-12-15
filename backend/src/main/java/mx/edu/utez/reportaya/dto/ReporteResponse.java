package mx.edu.utez.reportaya.dto;

import mx.edu.utez.reportaya.entity.EstadoReporte;
import mx.edu.utez.reportaya.entity.Reporte;

import java.time.LocalDateTime;

public record ReporteResponse(
        Long id,
        String tipo,
        String descripcion,
        Double latitud,
        Double longitud,
        String direccion,
        EstadoReporte estado,
        Integer totalVotos,
        LocalDateTime fechaCreacion,
        LocalDateTime fechaActualizacion,
        Long autorId,
        String autorNombre,
        boolean esMio,
        boolean votadoPorMi,
        Long municipioId,
        String municipioNombre,
        String calificacion,
        int vecesReabierto,
        boolean reasignacionSolicitada,
        String motivoReasignacion
) {
    // Debe llamarse dentro de una transacción (el autor es LAZY)
    public static ReporteResponse from(Reporte r, Long usuarioActualId, boolean votadoPorMi) {
        Long autorId = r.getUsuario().getId();
        return new ReporteResponse(
                r.getId(), r.getTipo(), r.getDescripcion(), r.getLatitud(), r.getLongitud(),
                r.getDireccion(), r.getEstado(), r.getTotalVotos(), r.getFechaCreacion(),
                r.getFechaActualizacion(), autorId, r.getUsuario().getNombre(),
                autorId.equals(usuarioActualId), votadoPorMi,
                r.getMunicipio() == null ? null : r.getMunicipio().getId(),
                r.getMunicipio() == null ? null : r.getMunicipio().getNombre(),
                r.getCalificacion(),
                r.getVecesReabierto() == null ? 0 : r.getVecesReabierto(),
                Boolean.TRUE.equals(r.getReasignacionSolicitada()),
                r.getMotivoReasignacion()
        );
    }
}
