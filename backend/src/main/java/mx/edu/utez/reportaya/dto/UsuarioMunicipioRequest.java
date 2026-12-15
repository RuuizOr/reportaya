package mx.edu.utez.reportaya.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/**
 * Alta y edición de usuarios desde el panel del SuperAdmin.
 * Cada cuenta del municipio pertenece a uno de los 36 municipios (uno por cuenta).
 * La contraseña es obligatoria al crear; al editar, si viene vacía no se cambia.
 */
public record UsuarioMunicipioRequest(
        @NotBlank(message = "El nombre es obligatorio")
        @Size(max = 100, message = "El nombre no puede pasar de 100 caracteres")
        String nombre,

        @NotBlank(message = "El correo es obligatorio")
        @Email(message = "El correo no tiene un formato válido")
        @Size(max = 120, message = "El correo no puede pasar de 120 caracteres")
        String correo,

        @Size(max = 64, message = "La contraseña no puede pasar de 64 caracteres")
        String password,

        // Obligatorio para cuentas del municipio; se ignora en ciudadanos
        Long municipioId
) {
}
