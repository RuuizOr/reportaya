package mx.edu.utez.reportaya.service;

import mx.edu.utez.reportaya.entity.Reporte;
import mx.edu.utez.reportaya.entity.Rol;
import mx.edu.utez.reportaya.entity.Usuario;
import mx.edu.utez.reportaya.exception.ApiException;
import org.springframework.stereotype.Component;

/**
 * Reglas de qué reportes puede ver o atender cada cuenta:
 * - MUNICIPIO: solo los de su municipio (siempre, aunque pida otro).
 * - SUPERADMIN: todos; puede filtrar por un municipio.
 * - CIUDADANO: ve el mapa de todo el estado; puede filtrar por municipio.
 */
@Component
public class AlcanceMunicipal {

    /** Municipio al que se limita una consulta. null = todos. */
    public Long municipioPara(Usuario u, Long solicitado) {
        if (u.getRol() == Rol.MUNICIPIO) {
            return municipioDe(u);
        }
        return solicitado;
    }

    /** Un municipio no puede ver ni modificar reportes de otro: responde como si no existiera. */
    public void verificar(Usuario u, Reporte r) {
        if (u.getRol() != Rol.MUNICIPIO) return;
        Long propio = municipioDe(u);
        if (r.getMunicipio() == null || !propio.equals(r.getMunicipio().getId())) {
            throw ApiException.noEncontrado("El reporte no existe");
        }
    }

    private Long municipioDe(Usuario u) {
        if (u.getMunicipio() == null) {
            throw ApiException.prohibido("Tu cuenta no tiene un municipio asignado. Pide al administrador que te asigne uno");
        }
        return u.getMunicipio().getId();
    }
}
