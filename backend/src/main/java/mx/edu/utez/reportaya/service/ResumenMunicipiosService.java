package mx.edu.utez.reportaya.service;

import lombok.RequiredArgsConstructor;
import mx.edu.utez.reportaya.dto.MunicipioResumenResponse;
import mx.edu.utez.reportaya.dto.UsuarioResponse;
import mx.edu.utez.reportaya.entity.EstadoReporte;
import mx.edu.utez.reportaya.entity.Rol;
import mx.edu.utez.reportaya.entity.Usuario;
import mx.edu.utez.reportaya.repository.MunicipioRepository;
import mx.edu.utez.reportaya.repository.ReporteRepository;
import mx.edu.utez.reportaya.repository.UsuarioRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.EnumMap;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

// Vista general del SuperAdmin: los 36 municipios con su cuenta y sus reportes
@Service
@RequiredArgsConstructor
public class ResumenMunicipiosService {

    private final MunicipioRepository municipioRepository;
    private final ReporteRepository reporteRepository;
    private final UsuarioRepository usuarioRepository;

    @Transactional(readOnly = true)
    public List<MunicipioResumenResponse> listar() {
        Map<Long, Map<EstadoReporte, Long>> conteos = new HashMap<>();
        for (Object[] fila : reporteRepository.contarPorMunicipioYEstado()) {
            conteos.computeIfAbsent((Long) fila[0], k -> new EnumMap<>(EstadoReporte.class))
                    .put((EstadoReporte) fila[1], (Long) fila[2]);
        }
        Map<Long, Long> solicitudes = new HashMap<>();
        for (Object[] fila : reporteRepository.contarSolicitudesReasignacion()) {
            solicitudes.put((Long) fila[0], (Long) fila[1]);
        }
        Map<Long, Usuario> cuentas = new HashMap<>();
        for (Usuario u : usuarioRepository.findByRolOrderByNombreAsc(Rol.MUNICIPIO)) {
            if (u.getMunicipio() != null) cuentas.putIfAbsent(u.getMunicipio().getId(), u);
        }
        return municipioRepository.findAllByOrderByNombreAsc().stream().map(m -> {
            Map<EstadoReporte, Long> c = conteos.getOrDefault(m.getId(), Map.of());
            Usuario cuenta = cuentas.get(m.getId());
            return new MunicipioResumenResponse(m.getId(), m.getClave(), m.getNombre(),
                    cuenta == null ? null : UsuarioResponse.from(cuenta),
                    c.getOrDefault(EstadoReporte.PENDIENTE, 0L),
                    c.getOrDefault(EstadoReporte.EN_PROCESO, 0L),
                    c.getOrDefault(EstadoReporte.RESUELTO, 0L),
                    solicitudes.getOrDefault(m.getId(), 0L));
        }).toList();
    }
}
