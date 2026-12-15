package mx.edu.utez.reportaya.config;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import mx.edu.utez.reportaya.entity.Municipio;
import mx.edu.utez.reportaya.entity.Reporte;
import mx.edu.utez.reportaya.entity.Rol;
import mx.edu.utez.reportaya.entity.Usuario;
import mx.edu.utez.reportaya.repository.MunicipioRepository;
import mx.edu.utez.reportaya.repository.ReporteRepository;
import mx.edu.utez.reportaya.repository.UsuarioRepository;
import mx.edu.utez.reportaya.service.CatalogoMunicipiosService;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;

/**
 * Corre al arrancar, antes que DataSeeder:
 * 1. Crea en la tabla los 36 municipios de Morelos (si faltan).
 * 2. Bases que ya tenían datos: asigna municipio a los reportes viejos con sus coordenadas.
 * 3. Cuentas MUNICIPIO creadas antes de este cambio (solo existía la de Cuernavaca)
 *    quedan ligadas a Cuernavaca.
 */
@Slf4j
@Component
@Order(2)
@RequiredArgsConstructor
public class InicializadorMunicipios implements CommandLineRunner {

    static final String CLAVE_CUERNAVACA = "17007";

    private final CatalogoMunicipiosService catalogo;
    private final MunicipioRepository municipioRepository;
    private final ReporteRepository reporteRepository;
    private final UsuarioRepository usuarioRepository;

    @Override
    @Transactional
    public void run(String... args) {
        int nuevos = catalogo.sincronizar();
        if (nuevos > 0) log.info("Municipios de Morelos creados: {}", nuevos);

        List<Reporte> sinMunicipio = reporteRepository.findByMunicipioIsNull();
        if (!sinMunicipio.isEmpty()) {
            int asignados = 0;
            for (Reporte r : sinMunicipio) {
                Optional<Municipio> m = catalogo.ubicar(r.getLatitud(), r.getLongitud());
                if (m.isPresent()) {
                    r.setMunicipio(m.get());
                    asignados++;
                }
            }
            log.info("Reportes sin municipio: {}. Asignados por coordenadas: {}. Fuera de Morelos: {}",
                    sinMunicipio.size(), asignados, sinMunicipio.size() - asignados);
        }

        List<Usuario> cuentasSinMunicipio = usuarioRepository.findByRolAndMunicipioIsNull(Rol.MUNICIPIO);
        if (!cuentasSinMunicipio.isEmpty()) {
            Municipio cuernavaca = municipioRepository.findByClave(CLAVE_CUERNAVACA).orElseThrow();
            boolean ocupado = usuarioRepository.findFirstByRolAndMunicipioId(Rol.MUNICIPIO, cuernavaca.getId()).isPresent();
            // Solo una cuenta por municipio: la primera sin municipio se queda con Cuernavaca,
            // las demás las asigna el SuperAdmin desde el panel
            if (!ocupado) {
                Usuario u = cuentasSinMunicipio.get(0);
                u.setMunicipio(cuernavaca);
                log.info("La cuenta {} quedó asignada a Cuernavaca", u.getCorreo());
            }
        }
    }
}
