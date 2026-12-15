package mx.edu.utez.reportaya.dto;

import mx.edu.utez.reportaya.entity.Municipio;

public record MunicipioResponse(Long id, String clave, String nombre) {
    public static MunicipioResponse from(Municipio m) {
        return m == null ? null : new MunicipioResponse(m.getId(), m.getClave(), m.getNombre());
    }
}
