package mx.edu.utez.reportaya.dto;

import jakarta.validation.constraints.NotNull;

public record ActivoRequest(
        @NotNull(message = "Indica si debe quedar activo o inactivo")
        Boolean activo
) {
}
