package mx.edu.utez.reportaya.dto;

import mx.edu.utez.reportaya.entity.EstadoReporte;
import mx.edu.utez.reportaya.entity.HistorialEstado;

import java.time.LocalDateTime;

public record HistorialResponse(
        Long id,
        EstadoReporte estadoAnterior,
        EstadoReporte estadoNuevo,
        String comentario,
        LocalDateTime fecha,
        String usuarioNombre
) {
    public static HistorialResponse from(HistorialEstado h) {
        return new HistorialResponse(h.getId(), h.getEstadoAnterior(), h.getEstadoNuevo(),
                h.getComentario(), h.getFecha(), h.getUsuario().getNombre());
    }
}
