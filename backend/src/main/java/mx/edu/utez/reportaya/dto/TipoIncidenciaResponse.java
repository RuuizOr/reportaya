package mx.edu.utez.reportaya.dto;

import com.fasterxml.jackson.annotation.JsonInclude;
import mx.edu.utez.reportaya.entity.TipoIncidencia;

// totalReportes solo se llena en el panel del SuperAdmin
@JsonInclude(JsonInclude.Include.NON_NULL)
public record TipoIncidenciaResponse(
        Long id,
        String codigo,
        String nombre,
        String color,
        String icono,
        boolean activo,
        Long totalReportes
) {
    public static TipoIncidenciaResponse from(TipoIncidencia t, Long totalReportes) {
        return new TipoIncidenciaResponse(t.getId(), t.getCodigo(), t.getNombre(), t.getColor(), t.getIcono(),
                Boolean.TRUE.equals(t.getActivo()), totalReportes);
    }
}
