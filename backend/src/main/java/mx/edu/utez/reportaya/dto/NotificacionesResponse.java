package mx.edu.utez.reportaya.dto;

import java.util.List;

// Lo que pinta la campana: los avisos recientes y cuántos faltan por leer
public record NotificacionesResponse(long noLeidas, List<NotificacionResponse> recientes) {
}
