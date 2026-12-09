package mx.edu.utez.reportaya.security;

import lombok.RequiredArgsConstructor;
import mx.edu.utez.reportaya.entity.Usuario;
import mx.edu.utez.reportaya.repository.UsuarioRepository;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

import java.util.List;

// Carga el usuario por correo y le asigna su rol como ROLE_CIUDADANO / ROLE_MUNICIPIO / ROLE_SUPERADMIN
@Service
@RequiredArgsConstructor
public class UsuarioDetailsService implements UserDetailsService {

    private final UsuarioRepository usuarioRepository;

    @Override
    public UserDetails loadUserByUsername(String correo) throws UsernameNotFoundException {
        Usuario u = usuarioRepository.findByCorreoIgnoreCase(correo)
                .orElseThrow(() -> new UsernameNotFoundException("Usuario no encontrado"));
        // Una cuenta desactivada queda "disabled" y el filtro JWT no la autentica
        return new User(u.getCorreo(), u.getPassword(), u.estaActivo(), true, true, true,
                List.of(new SimpleGrantedAuthority("ROLE_" + u.getRol().name())));
    }
}
