package mx.edu.utez.reportaya.service;

import lombok.RequiredArgsConstructor;
import mx.edu.utez.reportaya.entity.Usuario;
import mx.edu.utez.reportaya.exception.ApiException;
import mx.edu.utez.reportaya.repository.UsuarioRepository;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;

// Obtiene la entidad Usuario de quien hace la petición (a partir del JWT)
@Service
@RequiredArgsConstructor
public class UsuarioActualService {

    private final UsuarioRepository usuarioRepository;

    public Usuario obtener() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated()) {
            throw ApiException.noAutorizado("Debes iniciar sesión");
        }
        return usuarioRepository.findByCorreoIgnoreCase(auth.getName())
                .orElseThrow(() -> ApiException.noAutorizado("La sesión ya no es válida"));
    }
}
