package mx.edu.utez.reportaya.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

// El SuperAdmin pasa el reporte a otro municipio
public record ReasignacionRequest(
        @NotNull(message = "Elige el municipio")
        Long municipioId,

        @Size(max = 300, message = "El comentario no puede pasar de 300 caracteres")
        String comentario
) {
}
