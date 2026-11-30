package mx.edu.utez.reportaya.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import mx.edu.utez.reportaya.entity.EstadoReporte;

public record CambioEstadoRequest(
        @NotNull(message = "El estado nuevo es obligatorio")
        EstadoReporte estadoNuevo,

        @NotBlank(message = "El comentario es obligatorio")
        @Size(max = 500, message = "El comentario no puede pasar de 500 caracteres")
        String comentario
) {
}
