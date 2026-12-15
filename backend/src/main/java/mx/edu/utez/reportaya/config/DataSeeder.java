package mx.edu.utez.reportaya.config;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import mx.edu.utez.reportaya.entity.*;
import mx.edu.utez.reportaya.repository.HistorialEstadoRepository;
import mx.edu.utez.reportaya.repository.MunicipioRepository;
import mx.edu.utez.reportaya.repository.ReporteRepository;
import mx.edu.utez.reportaya.repository.TipoIncidenciaRepository;
import mx.edu.utez.reportaya.repository.UsuarioRepository;
import mx.edu.utez.reportaya.repository.VotoRepository;
import mx.edu.utez.reportaya.service.CatalogoMunicipiosService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.annotation.Order;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

/**
 * Datos iniciales al arrancar la aplicación:
 * - Los 3 tipos de incidencia base se crean si el catálogo está vacío.
 * - Las cuentas del SuperAdmin y del municipio de Cuernavaca se crean siempre que no existan
 *   (no se pueden registrar desde la web). Las de los demás municipios las crea el SuperAdmin.
 * - Los datos de prueba (ciudadanos, reportes, votos e historial) solo se cargan si
 *   app.seed.enabled=true y todavía no existen. En prod se deja en false.
 */
@Slf4j
@Component
@Order(3)
@RequiredArgsConstructor
public class DataSeeder implements CommandLineRunner {

    private static final String CORREO_MUNICIPIO = "municipio@reportaya.com";
    private static final String CORREO_SUPERADMIN = "superadmin@reportaya.com";
    // Si este ciudadano de prueba ya existe, los datos de prueba ya se cargaron antes
    private static final String CORREO_PRUEBA = "ana@correo.com";

    private final UsuarioRepository usuarioRepository;
    private final TipoIncidenciaRepository tipoRepository;
    private final ReporteRepository reporteRepository;
    private final VotoRepository votoRepository;
    private final HistorialEstadoRepository historialRepository;
    private final PasswordEncoder passwordEncoder;
    private final MunicipioRepository municipioRepository;
    private final CatalogoMunicipiosService catalogo;

    @Value("${app.seed.enabled:true}")
    private boolean seedEnabled;

    // Datos de un reporte semilla
    private record Semilla(String tipo, String descripcion, double lat, double lng, String direccion,
                           EstadoReporte estado, int autor, int votos, int diasAtras) {
    }

    @Override
    @Transactional
    public void run(String... args) {
        // ===== Catálogo base de tipos de incidencia (si está vacío) =====
        if (tipoRepository.count() == 0) {
            log.info("Creando el catálogo base de tipos de incidencia...");
            tipoRepository.save(new TipoIncidencia("BACHE", "Bache", "#C52E36", "ALERTA"));
            tipoRepository.save(new TipoIncidencia("FUGA_AGUA", "Fuga de agua", "#20438E", "GOTA"));
            tipoRepository.save(new TipoIncidencia("LUMINARIA", "Luminaria", "#D99A16", "FOCO"));
        }

        // ===== Cuenta del SuperAdmin (siempre) =====
        if (!usuarioRepository.existsByCorreoIgnoreCase(CORREO_SUPERADMIN)) {
            log.info("Creando la cuenta del SuperAdmin...");
            usuario("Administrador ReportaYa", CORREO_SUPERADMIN, "Admin12345", Rol.SUPERADMIN);
        }

        // ===== Cuenta del municipio (siempre) =====
        Usuario municipio = usuarioRepository.findByCorreoIgnoreCase(CORREO_MUNICIPIO)
                .orElseGet(() -> {
                    log.info("Creando la cuenta del municipio de Cuernavaca...");
                    Usuario u = new Usuario("Municipio de Cuernavaca", CORREO_MUNICIPIO,
                            passwordEncoder.encode("Municipio123"), Rol.MUNICIPIO);
                    u.setMunicipio(municipioRepository.findByClave(InicializadorMunicipios.CLAVE_CUERNAVACA).orElseThrow());
                    return usuarioRepository.save(u);
                });

        // ===== Datos de prueba (solo si están habilitados y no se han cargado) =====
        if (!seedEnabled || usuarioRepository.existsByCorreoIgnoreCase(CORREO_PRUEBA)) {
            return;
        }
        log.info("Cargando datos de prueba de ReportaYa...");

        // ===== Usuarios de prueba =====
        // Índices 0 y 1: ciudadanos de prueba. Del 2 al 7: vecinos que solo aportan votos y reportes.
        List<Usuario> ciudadanos = new ArrayList<>();
        ciudadanos.add(usuario("Ana López", CORREO_PRUEBA, "Ciudadano123", Rol.CIUDADANO));
        ciudadanos.add(usuario("Carlos Méndez", "carlos@correo.com", "Ciudadano123", Rol.CIUDADANO));
        String[] vecinos = {"María Torres", "Jorge Salgado", "Lucía Ramírez", "Pedro Ocampo", "Sofía Bahena", "Luis Ortega"};
        for (int i = 0; i < vecinos.length; i++) {
            ciudadanos.add(usuario(vecinos[i], "vecino" + (i + 1) + "@correo.com", "Vecino123", Rol.CIUDADANO));
        }

        // ===== Reportes: la mayoría en Cuernavaca y algunos en otros municipios =====
        List<Semilla> semillas = List.of(
                new Semilla("BACHE", "Bache profundo en el carril derecho, ya dañó las llantas de varios autos.",
                        18.91862, -99.23472, "Av. Morelos 210, Centro, Cuernavaca", EstadoReporte.PENDIENTE, 0, 7, 3),
                new Semilla("BACHE", "Hundimiento en la esquina que se llena de agua cuando llueve.",
                        18.92150, -99.23250, "Calle Matamoros 45, Centro, Cuernavaca", EstadoReporte.EN_PROCESO, 1, 5, 12),
                new Semilla("FUGA_AGUA", "Fuga constante de agua limpia que sale de la banqueta desde hace días.",
                        18.93700, -99.22100, "Av. Río Mayo 1200, Vista Hermosa, Cuernavaca", EstadoReporte.PENDIENTE, 2, 6, 2),
                new Semilla("LUMINARIA", "Tres luminarias apagadas, la calle queda completamente oscura en la noche.",
                        18.94200, -99.23300, "Av. Domingo Diez 1500, Lomas de la Selva, Cuernavaca", EstadoReporte.PENDIENTE, 3, 4, 5),
                new Semilla("BACHE", "Varios baches seguidos frente a la escuela, los autos frenan de golpe.",
                        18.92450, -99.22100, "Av. Plan de Ayala 520, Teopanzolco, Cuernavaca", EstadoReporte.RESUELTO, 0, 3, 30),
                new Semilla("FUGA_AGUA", "Fuga de aguas negras con mal olor junto a la parada del camión.",
                        18.92900, -99.21700, "Av. Teopanzolco 300, Reforma, Cuernavaca", EstadoReporte.EN_PROCESO, 4, 6, 9),
                new Semilla("LUMINARIA", "La luminaria parpadea toda la noche y luego se apaga.",
                        18.91500, -99.23200, "Blvd. Benito Juárez 85, Centro, Cuernavaca", EstadoReporte.RESUELTO, 1, 2, 25),
                new Semilla("BACHE", "Bache grande a la mitad del carril, peligroso para motociclistas.",
                        18.94700, -99.24100, "Av. Emiliano Zapata 900, Tlaltenango, Cuernavaca", EstadoReporte.PENDIENTE, 5, 5, 1),
                new Semilla("FUGA_AGUA", "Tubo roto en la esquina, el agua corre hacia la calle.",
                        18.93800, -99.22900, "Av. Vicente Guerrero 1100, Lomas de Cortés, Cuernavaca", EstadoReporte.PENDIENTE, 1, 3, 4),
                new Semilla("LUMINARIA", "Poste sin luz en la entrada de la privada, se siente inseguro.",
                        18.92000, -99.21200, "Av. Cuauhtémoc 120, Chapultepec, Cuernavaca", EstadoReporte.EN_PROCESO, 6, 4, 14),
                new Semilla("BACHE", "Bache que se hizo después de la última lluvia, cada vez está más grande.",
                        18.90500, -99.23600, "Av. Morelos Sur 1800, Las Palmas, Cuernavaca", EstadoReporte.PENDIENTE, 7, 2, 6),
                new Semilla("FUGA_AGUA", "Fuga en el medidor de la toma, se desperdicia mucha agua.",
                        18.91600, -99.23700, "Calle Galeana 60, Centro, Cuernavaca", EstadoReporte.RESUELTO, 0, 1, 20),
                new Semilla("LUMINARIA", "Toda la cuadra está sin alumbrado desde la semana pasada.",
                        18.91750, -99.23550, "Calle Leyva 33, Centro, Cuernavaca", EstadoReporte.PENDIENTE, 2, 3, 8),
                new Semilla("BACHE", "Bache en el acceso al estacionamiento, raspa la parte baja de los autos.",
                        18.98000, -99.24000, "Av. Universidad 1001, Chamilpa, Cuernavaca", EstadoReporte.EN_PROCESO, 3, 1, 10),
                new Semilla("FUGA_AGUA", "Pequeña fuga junto al jardín que dejó la tierra lodosa.",
                        18.92030, -99.23380, "Calle Hidalgo 15, Centro, Cuernavaca", EstadoReporte.RESUELTO, 4, 0, 35),
                // Otros municipios: solo los ve la cuenta de cada municipio (y el SuperAdmin)
                new Semilla("BACHE", "Bache enorme frente al mercado, los camiones lo esquivan invadiendo el otro carril.",
                        18.88150, -99.17700, "Av. Cuauhnáhuac, Centro, Jiutepec", EstadoReporte.PENDIENTE, 5, 3, 2),
                new Semilla("LUMINARIA", "La calle completa está sin luz desde hace una semana.",
                        18.81200, -98.95400, "Calle Galeana, Centro, Cuautla", EstadoReporte.PENDIENTE, 6, 2, 7),
                new Semilla("FUGA_AGUA", "Fuga en la tubería principal, el agua corre por toda la calle.",
                        18.85460, -99.22650, "Calle Emiliano Zapata, Centro, Temixco", EstadoReporte.PENDIENTE, 7, 1, 3)
        );

        LocalDateTime ahora = LocalDateTime.now();
        int creados = 0;
        for (Semilla s : semillas) {
            Usuario autor = ciudadanos.get(s.autor());
            LocalDateTime creado = ahora.minusDays(s.diasAtras()).minusHours(2L + creados);

            Reporte r = new Reporte();
            r.setTipo(s.tipo());
            r.setDescripcion(s.descripcion());
            r.setLatitud(s.lat());
            r.setLongitud(s.lng());
            r.setDireccion(s.direccion());
            r.setEstado(s.estado());
            r.setFechaCreacion(creado);
            r.setFechaActualizacion(creado);
            r.setUsuario(autor);
            r.setMunicipio(catalogo.ubicar(s.lat(), s.lng()).orElse(null));
            r.setTotalVotos(0);
            r = reporteRepository.save(r);

            // Votos de otros ciudadanos (nunca del autor)
            int votos = 0;
            for (Usuario votante : ciudadanos) {
                if (votos >= s.votos()) break;
                if (votante.getId().equals(autor.getId())) continue;
                Voto v = new Voto(votante, r);
                v.setFecha(creado.plusHours(3L + votos));
                votoRepository.save(v);
                votos++;
            }
            r.setTotalVotos(votos);

            // Historial según el estado actual
            if (s.estado() != EstadoReporte.PENDIENTE) {
                LocalDateTime cambio1 = creado.plusDays(Math.max(1, s.diasAtras() / 3));
                historial(r, EstadoReporte.PENDIENTE, EstadoReporte.EN_PROCESO,
                        "Se asignó una cuadrilla para revisar la falla.", cambio1, municipio);
                r.setFechaActualizacion(cambio1);

                if (s.estado() == EstadoReporte.RESUELTO) {
                    LocalDateTime cambio2 = cambio1.plusDays(Math.max(1, s.diasAtras() / 4));
                    historial(r, EstadoReporte.EN_PROCESO, EstadoReporte.RESUELTO,
                            "Trabajos terminados. Gracias por reportar.", cambio2, municipio);
                    r.setFechaActualizacion(cambio2);
                }
            }
            reporteRepository.save(r);
            creados++;
        }

        log.info("Datos de prueba listos: {} usuarios y {} reportes", usuarioRepository.count(), creados);
    }

    private Usuario usuario(String nombre, String correo, String password, Rol rol) {
        Usuario u = new Usuario(nombre, correo, passwordEncoder.encode(password), rol);
        return usuarioRepository.save(u);
    }

    private void historial(Reporte r, EstadoReporte anterior, EstadoReporte nuevo, String comentario,
                           LocalDateTime fecha, Usuario municipio) {
        HistorialEstado h = new HistorialEstado();
        h.setReporte(r);
        h.setEstadoAnterior(anterior);
        h.setEstadoNuevo(nuevo);
        h.setComentario(comentario);
        h.setFecha(fecha);
        h.setUsuario(municipio);
        historialRepository.save(h);
    }
}
