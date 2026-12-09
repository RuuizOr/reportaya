package mx.edu.utez.reportaya.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record TipoIncidenciaRequest(
        @NotBlank(message = "El nombre es obligatorio")
        @Size(max = 60, message = "El nombre no puede pasar de 60 caracteres")
        String nombre,

        @NotBlank(message = "El color es obligatorio")
        @Pattern(regexp = "^#[0-9A-Fa-f]{6}$", message = "El color debe tener el formato #RRGGBB")
        String color,

        @NotBlank(message = "El ícono es obligatorio")
        @Pattern(regexp = "^(ALERTA|GOTA|FOCO|BASURA|ARBOL|SEMAFORO|CONO|PIN)$", message = "El ícono no es válido")
        String icono
) {
}
