package mx.edu.utez.reportaya.service;

import lombok.RequiredArgsConstructor;
import mx.edu.utez.reportaya.dto.UsuarioMunicipioRequest;
import mx.edu.utez.reportaya.dto.UsuarioResponse;
import mx.edu.utez.reportaya.entity.Municipio;
import mx.edu.utez.reportaya.entity.Rol;
import mx.edu.utez.reportaya.entity.Usuario;
import mx.edu.utez.reportaya.exception.ApiException;
import mx.edu.utez.reportaya.repository.ReporteRepository;
import mx.edu.utez.reportaya.repository.UsuarioRepository;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

/**
 * Usuarios desde el panel del SuperAdmin.
 * - Municipio: alta, edición y desactivación (los que atienden los reportes).
 * - Ciudadanos: se registran solos; aquí se consultan, editan o desactivan.
 * La baja es lógica: se desactivan para no perder sus reportes ni el historial.
 */
@Service
@RequiredArgsConstructor
public class AdminUsuarioService {

    private final UsuarioRepository usuarioRepository;
    private final ReporteRepository reporteRepository;
    private final PasswordEncoder passwordEncoder;
    private final CatalogoMunicipiosService municipios;

    @Transactional(readOnly = true)
    public List<UsuarioResponse> listar(Rol rol) {
        if (rol != Rol.MUNICIPIO && rol != Rol.CIUDADANO) {
            throw ApiException.peticionInvalida("Solo se pueden listar usuarios del municipio o ciudadanos");
        }
        Map<Long, Long> totales = new HashMap<>();
        for (Object[] fila : reporteRepository.contarPorUsuario()) {
            totales.put((Long) fila[0], (Long) fila[1]);
        }
        return usuarioRepository.findByRolOrderByNombreAsc(rol).stream()
                .map(u -> UsuarioResponse.from(u, totales.getOrDefault(u.getId(), 0L)))
                .toList();
    }

    @Transactional
    public UsuarioResponse crear(UsuarioMunicipioRequest req) {
        String correo = req.correo().trim().toLowerCase(Locale.ROOT);
        if (usuarioRepository.existsByCorreoIgnoreCase(correo)) {
            throw ApiException.conflicto("Ya existe una cuenta con ese correo");
        }
        validarPassword(req.password(), true);
        Municipio municipio = municipioLibre(req.municipioId(), null);
        Usuario u = new Usuario(req.nombre().trim(), correo, passwordEncoder.encode(req.password()), Rol.MUNICIPIO);
        u.setMunicipio(municipio);
        return UsuarioResponse.from(usuarioRepository.save(u));
    }

    @Transactional
    public UsuarioResponse actualizar(Long id, UsuarioMunicipioRequest req) {
        Usuario u = buscar(id);
        String correo = req.correo().trim().toLowerCase(Locale.ROOT);
        if (usuarioRepository.existsByCorreoIgnoreCaseAndIdNot(correo, id)) {
            throw ApiException.conflicto("Ya existe una cuenta con ese correo");
        }
        if (u.getRol() == Rol.MUNICIPIO) {
            u.setMunicipio(municipioLibre(req.municipioId(), u.getId()));
        }
        u.setNombre(req.nombre().trim());
        u.setCorreo(correo);
        if (validarPassword(req.password(), false)) {
            u.setPassword(passwordEncoder.encode(req.password()));
        }
        return UsuarioResponse.from(u);
    }

    @Transactional
    public UsuarioResponse cambiarActivo(Long id, boolean activo) {
        Usuario u = buscar(id);
        u.setActivo(activo);
        return UsuarioResponse.from(u);
    }

    /**
     * Cada municipio tiene una sola cuenta: valida que el municipio exista
     * y que no esté asignado a otra cuenta (distinta de idActual).
     */
    private Municipio municipioLibre(Long municipioId, Long idActual) {
        if (municipioId == null) {
            throw ApiException.peticionInvalida("Elige el municipio de la cuenta");
        }
        Municipio m = municipios.buscar(municipioId);
        usuarioRepository.findFirstByRolAndMunicipioId(Rol.MUNICIPIO, municipioId)
                .filter(otra -> !otra.getId().equals(idActual))
                .ifPresent(otra -> {
                    throw ApiException.conflicto(m.getNombre() + " ya tiene una cuenta (" + otra.getCorreo()
                            + "). Edita esa cuenta en lugar de crear otra");
                });
        return m;
    }

    // Desde este panel no se tocan las cuentas de SuperAdmin
    private Usuario buscar(Long id) {
        Usuario u = usuarioRepository.findById(id)
                .orElseThrow(() -> ApiException.noEncontrado("El usuario no existe"));
        if (u.getRol() == Rol.SUPERADMIN) {
            throw ApiException.noEncontrado("El usuario no existe");
        }
        return u;
    }

    /** Devuelve true si hay una contraseña nueva que guardar. */
    private boolean validarPassword(String password, boolean obligatoria) {
        if (password == null || password.isBlank()) {
            if (obligatoria) throw ApiException.peticionInvalida("La contraseña es obligatoria");
            return false;
        }
        if (password.length() < 8) {
            throw ApiException.peticionInvalida("La contraseña debe tener al menos 8 caracteres");
        }
        return true;
    }
}
