package mx.edu.utez.reportaya.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

// El municipio explica por qué el reporte no le corresponde
public record SolicitudReasignacionRequest(
        @NotBlank(message = "Explica por qué el reporte no le corresponde a tu municipio")
        @Size(max = 300, message = "El motivo no puede pasar de 300 caracteres")
        String motivo
) {
}
