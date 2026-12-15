package mx.edu.utez.reportaya.service;

import lombok.RequiredArgsConstructor;
import mx.edu.utez.reportaya.dto.AuthResponse;
import mx.edu.utez.reportaya.dto.LoginRequest;
import mx.edu.utez.reportaya.dto.RegistroRequest;
import mx.edu.utez.reportaya.dto.UsuarioResponse;
import mx.edu.utez.reportaya.entity.Rol;
import mx.edu.utez.reportaya.entity.Usuario;
import mx.edu.utez.reportaya.exception.ApiException;
import mx.edu.utez.reportaya.repository.UsuarioRepository;
import mx.edu.utez.reportaya.security.JwtService;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class AuthService {

    private final UsuarioRepository usuarioRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    // El registro web siempre crea CIUDADANOS; el municipio se crea con datos semilla
    @Transactional
    public UsuarioResponse registrar(RegistroRequest req) {
        String correo = req.correo().trim().toLowerCase();
        if (usuarioRepository.existsByCorreoIgnoreCase(correo)) {
            throw ApiException.conflicto("Ya existe una cuenta con ese correo");
        }
        Usuario u = new Usuario(req.nombre().trim(), correo, passwordEncoder.encode(req.password()), Rol.CIUDADANO);
        return UsuarioResponse.from(usuarioRepository.save(u));
    }

    @Transactional(readOnly = true)
    public AuthResponse login(LoginRequest req) {
        Usuario u = usuarioRepository.findByCorreoIgnoreCase(req.correo().trim())
                .orElseThrow(() -> ApiException.noAutorizado("Correo o contraseña incorrectos"));
        if (!passwordEncoder.matches(req.password(), u.getPassword())) {
            throw ApiException.noAutorizado("Correo o contraseña incorrectos");
        }
        if (!u.estaActivo()) {
            throw ApiException.prohibido("Tu cuenta está desactivada. Contacta al administrador");
        }
        return new AuthResponse(jwtService.generarToken(u), u.getId(), u.getNombre(), u.getCorreo(), u.getRol(),
                u.getMunicipio() == null ? null : u.getMunicipio().getId(),
                u.getMunicipio() == null ? null : u.getMunicipio().getNombre());
    }
}
