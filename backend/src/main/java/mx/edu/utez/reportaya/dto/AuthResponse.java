package mx.edu.utez.reportaya.dto;

import mx.edu.utez.reportaya.entity.Rol;

public record AuthResponse(
        String token,
        Long id,
        String nombre,
        String correo,
        Rol rol,
        // Solo cuentas MUNICIPIO
        Long municipioId,
        String municipioNombre
) {
}
