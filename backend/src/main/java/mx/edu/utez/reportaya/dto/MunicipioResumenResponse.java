package mx.edu.utez.reportaya.dto;

// Fila de la tabla de los 36 municipios del SuperAdmin
public record MunicipioResumenResponse(
        Long id,
        String clave,
        String nombre,
        UsuarioResponse cuenta,   // null si el municipio todavía no tiene cuenta
        long pendientes,
        long enProceso,
        long resueltos
) {
}
