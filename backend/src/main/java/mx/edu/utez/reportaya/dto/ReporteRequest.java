package mx.edu.utez.reportaya.dto;

import jakarta.validation.constraints.*;

public record ReporteRequest(
        @NotBlank(message = "El tipo de incidencia es obligatorio")
        @Size(max = 40, message = "El tipo de incidencia no es válido")
        String tipo,

        @NotBlank(message = "La descripción es obligatoria")
        @Size(max = 500, message = "La descripción no puede pasar de 500 caracteres")
        String descripcion,

        @NotNull(message = "La latitud es obligatoria")
        @DecimalMin(value = "-90.0", message = "La latitud debe estar entre -90 y 90")
        @DecimalMax(value = "90.0", message = "La latitud debe estar entre -90 y 90")
        Double latitud,

        @NotNull(message = "La longitud es obligatoria")
        @DecimalMin(value = "-180.0", message = "La longitud debe estar entre -180 y 180")
        @DecimalMax(value = "180.0", message = "La longitud debe estar entre -180 y 180")
        Double longitud,

        @Size(max = 255, message = "La dirección no puede pasar de 255 caracteres")
        String direccion
) {
}
