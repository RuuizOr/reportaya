package mx.edu.utez.reportaya.dto;

import mx.edu.utez.reportaya.entity.Notificacion;

import java.time.LocalDateTime;

public record NotificacionResponse(Long id, Long reporteId, String mensaje, boolean leida, LocalDateTime fecha) {
    public static NotificacionResponse from(Notificacion n) {
        return new NotificacionResponse(n.getId(), n.getReporte() == null ? null : n.getReporte().getId(),
                n.getMensaje(), Boolean.TRUE.equals(n.getLeida()), n.getFecha());
    }
}
