package mx.edu.utez.reportaya.service;

import lombok.RequiredArgsConstructor;
import mx.edu.utez.reportaya.dto.HistorialResponse;
import mx.edu.utez.reportaya.dto.ReporteCercanoResponse;
import mx.edu.utez.reportaya.dto.ReporteRequest;
import mx.edu.utez.reportaya.dto.ReporteResponse;
import mx.edu.utez.reportaya.entity.EstadoReporte;
import mx.edu.utez.reportaya.entity.Municipio;
import mx.edu.utez.reportaya.entity.Reporte;
import mx.edu.utez.reportaya.entity.Usuario;
import mx.edu.utez.reportaya.exception.ApiException;
import mx.edu.utez.reportaya.repository.HistorialEstadoRepository;
import mx.edu.utez.reportaya.repository.ReporteRepository;
import mx.edu.utez.reportaya.repository.VotoRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

@Service
@RequiredArgsConstructor
public class ReporteService {

    // Radio para considerar que un reporte es posible duplicado
    public static final double RADIO_DUPLICADOS_METROS = 50.0;

    private final ReporteRepository reporteRepository;
    private final VotoRepository votoRepository;
    private final HistorialEstadoRepository historialRepository;
    private final UsuarioActualService usuarioActualService;
    private final TipoIncidenciaService tipoService;
    private final CatalogoMunicipiosService municipios;
    private final AlcanceMunicipal alcance;

    @Transactional(readOnly = true)
    public List<ReporteResponse> listarParaMapa(String tipo, EstadoReporte estado, Long municipioId) {
        Usuario actual = usuarioActualService.obtener();
        Long municipio = alcance.municipioPara(actual, municipioId);
        Set<Long> votados = new HashSet<>(votoRepository.findReporteIdsByUsuarioId(actual.getId()));
        return reporteRepository.buscarParaMapa(tipo, estado, municipio).stream()
                .map(r -> ReporteResponse.from(r, actual.getId(), votados.contains(r.getId())))
                .toList();
    }

    @Transactional(readOnly = true)
    public ReporteResponse obtenerDetalle(Long id) {
        Usuario actual = usuarioActualService.obtener();
        Reporte r = buscar(id);
        alcance.verificar(actual, r);
        boolean votado = votoRepository.existsByUsuarioIdAndReporteId(actual.getId(), id);
        return ReporteResponse.from(r, actual.getId(), votado);
    }

    /**
     * Busca reportes del mismo tipo, no resueltos, a menos de 50 m.
     * Primero filtra en la BD con una "caja" aproximada y luego calcula
     * la distancia exacta con Haversine.
     */
    @Transactional(readOnly = true)
    public List<ReporteCercanoResponse> buscarCercanos(double lat, double lng, String tipo) {
        validarCoordenadas(lat, lng);
        Usuario actual = usuarioActualService.obtener();

        // 1 grado de latitud ≈ 111,320 m; la longitud depende de la latitud
        double deltaLat = RADIO_DUPLICADOS_METROS / 111_320.0;
        double deltaLng = RADIO_DUPLICADOS_METROS / (111_320.0 * Math.max(Math.cos(Math.toRadians(lat)), 0.01));

        List<Reporte> candidatos = reporteRepository.buscarCandidatosCercanos(
                tipo, lat - deltaLat, lat + deltaLat, lng - deltaLng, lng + deltaLng);

        Set<Long> votados = new HashSet<>(votoRepository.findReporteIdsByUsuarioId(actual.getId()));

        return candidatos.stream()
                .map(r -> new ReporteCercanoResponse(
                        ReporteResponse.from(r, actual.getId(), votados.contains(r.getId())),
                        Math.round(GeoUtils.haversine(lat, lng, r.getLatitud(), r.getLongitud()) * 10) / 10.0))
                .filter(c -> c.distanciaMetros() <= RADIO_DUPLICADOS_METROS)
                .sorted(Comparator.comparingDouble(ReporteCercanoResponse::distanciaMetros))
                .toList();
    }

    @Transactional
    public ReporteResponse crear(ReporteRequest req) {
        Usuario actual = usuarioActualService.obtener();
        tipoService.validarParaNuevoReporte(req.tipo());
        // El municipio sale de las coordenadas (límites oficiales), no de lo que diga el cliente
        Municipio municipio = municipios.ubicarObligatorio(req.latitud(), req.longitud());

        Reporte r = new Reporte();
        r.setTipo(req.tipo());
        r.setDescripcion(req.descripcion().trim());
        r.setLatitud(req.latitud());
        r.setLongitud(req.longitud());
        r.setDireccion(req.direccion() == null || req.direccion().isBlank()
                ? "Dirección no disponible" : req.direccion().trim());
        r.setEstado(EstadoReporte.PENDIENTE);
        r.setTotalVotos(0);
        r.setUsuario(actual);
        r.setMunicipio(municipio);

        return ReporteResponse.from(reporteRepository.save(r), actual.getId(), false);
    }

    @Transactional(readOnly = true)
    public List<ReporteResponse> misReportes() {
        Usuario actual = usuarioActualService.obtener();
        return reporteRepository.findByUsuarioIdOrderByFechaCreacionDesc(actual.getId()).stream()
                .map(r -> ReporteResponse.from(r, actual.getId(), false))
                .toList();
    }

    @Transactional(readOnly = true)
    public List<HistorialResponse> historial(Long reporteId) {
        alcance.verificar(usuarioActualService.obtener(), buscar(reporteId));
        return historialRepository.findByReporteIdOrderByFechaAsc(reporteId).stream()
                .map(HistorialResponse::from)
                .toList();
    }

    Reporte buscar(Long id) {
        return reporteRepository.findWithUsuarioById(id)
                .orElseThrow(() -> ApiException.noEncontrado("El reporte no existe"));
    }

    private void validarCoordenadas(double lat, double lng) {
        if (lat < -90 || lat > 90 || lng < -180 || lng > 180) {
            throw ApiException.peticionInvalida("Las coordenadas no son válidas");
        }
    }
}
