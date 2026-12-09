package mx.edu.utez.reportaya.dto;

import mx.edu.utez.reportaya.entity.Rol;
import mx.edu.utez.reportaya.entity.Usuario;

import java.time.LocalDateTime;

// Nunca incluye el password
public record UsuarioResponse(
        Long id,
        String nombre,
        String correo,
        Rol rol,
        boolean activo,
        LocalDateTime fechaRegistro
) {
    public static UsuarioResponse from(Usuario u) {
        return new UsuarioResponse(u.getId(), u.getNombre(), u.getCorreo(), u.getRol(), u.estaActivo(),
                u.getFechaRegistro());
    }
}
