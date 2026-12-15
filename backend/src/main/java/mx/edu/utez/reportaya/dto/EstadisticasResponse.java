package mx.edu.utez.reportaya.dto;

import java.util.Map;

public record EstadisticasResponse(
        long total,
        long pendientes,
        long enProceso,
        long resueltos,
        Map<String, Long> porTipo,  // codigo del tipo -> total
        MunicipioResponse municipio // null = todos los municipios (SuperAdmin)
) {
}
