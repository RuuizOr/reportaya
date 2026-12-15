package mx.edu.utez.reportaya.dto;

import com.fasterxml.jackson.annotation.JsonInclude;
import mx.edu.utez.reportaya.entity.Rol;
import mx.edu.utez.reportaya.entity.Usuario;

import java.time.LocalDateTime;

// Nunca incluye el password. totalReportes solo se llena en el panel del SuperAdmin
@JsonInclude(JsonInclude.Include.NON_NULL)
public record UsuarioResponse(
        Long id,
        String nombre,
        String correo,
        Rol rol,
        boolean activo,
        LocalDateTime fechaRegistro,
        Long totalReportes,
        Long municipioId,
        String municipioNombre
) {
    public static UsuarioResponse from(Usuario u) {
        return from(u, null);
    }

    public static UsuarioResponse from(Usuario u, Long totalReportes) {
        return new UsuarioResponse(u.getId(), u.getNombre(), u.getCorreo(), u.getRol(), u.estaActivo(),
                u.getFechaRegistro(), totalReportes,
                u.getMunicipio() == null ? null : u.getMunicipio().getId(),
                u.getMunicipio() == null ? null : u.getMunicipio().getNombre());
    }
}
