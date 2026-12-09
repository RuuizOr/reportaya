package mx.edu.utez.reportaya.service;

import lombok.RequiredArgsConstructor;
import mx.edu.utez.reportaya.dto.UsuarioMunicipioRequest;
import mx.edu.utez.reportaya.dto.UsuarioResponse;
import mx.edu.utez.reportaya.entity.Rol;
import mx.edu.utez.reportaya.entity.Usuario;
import mx.edu.utez.reportaya.exception.ApiException;
import mx.edu.utez.reportaya.repository.UsuarioRepository;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Locale;

/**
 * CRUD de los usuarios del municipio (los que atienden los reportes).
 * La baja es lógica: se desactivan para no perder el historial que firmaron.
 */
@Service
@RequiredArgsConstructor
public class AdminUsuarioService {

    private final UsuarioRepository usuarioRepository;
    private final PasswordEncoder passwordEncoder;

    @Transactional(readOnly = true)
    public List<UsuarioResponse> listar() {
        return usuarioRepository.findByRolOrderByNombreAsc(Rol.MUNICIPIO).stream()
                .map(UsuarioResponse::from)
                .toList();
    }

    @Transactional
    public UsuarioResponse crear(UsuarioMunicipioRequest req) {
        String correo = req.correo().trim().toLowerCase(Locale.ROOT);
        if (usuarioRepository.existsByCorreoIgnoreCase(correo)) {
            throw ApiException.conflicto("Ya existe una cuenta con ese correo");
        }
        validarPassword(req.password(), true);
        Usuario u = new Usuario(req.nombre().trim(), correo, passwordEncoder.encode(req.password()), Rol.MUNICIPIO);
        return UsuarioResponse.from(usuarioRepository.save(u));
    }

    @Transactional
    public UsuarioResponse actualizar(Long id, UsuarioMunicipioRequest req) {
        Usuario u = buscar(id);
        String correo = req.correo().trim().toLowerCase(Locale.ROOT);
        if (usuarioRepository.existsByCorreoIgnoreCaseAndIdNot(correo, id)) {
            throw ApiException.conflicto("Ya existe una cuenta con ese correo");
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

    // Solo se administran cuentas del municipio desde este panel
    private Usuario buscar(Long id) {
        Usuario u = usuarioRepository.findById(id)
                .orElseThrow(() -> ApiException.noEncontrado("El usuario no existe"));
        if (u.getRol() != Rol.MUNICIPIO) {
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
