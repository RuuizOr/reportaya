package mx.edu.utez.reportaya.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/** Respuesta del vecino a "¿Quedó bien?". Si es no, el comentario es obligatorio. */
public record CalificacionRequest(
        @NotNull(message = "Indica si quedó bien o no")
        Boolean quedoBien,

        @Size(max = 400, message = "El comentario no puede pasar de 400 caracteres")
        String comentario
) {
}
