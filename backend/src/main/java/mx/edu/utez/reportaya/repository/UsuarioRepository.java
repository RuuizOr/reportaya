package mx.edu.utez.reportaya.repository;

import mx.edu.utez.reportaya.entity.Rol;
import mx.edu.utez.reportaya.entity.Usuario;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface UsuarioRepository extends JpaRepository<Usuario, Long> {

    Optional<Usuario> findByCorreoIgnoreCase(String correo);

    boolean existsByCorreoIgnoreCase(String correo);

    boolean existsByCorreoIgnoreCaseAndIdNot(String correo, Long id);

    List<Usuario> findByRolOrderByNombreAsc(Rol rol);

    // Cuenta municipal ya asignada a un municipio (solo puede haber una por municipio)
    Optional<Usuario> findFirstByRolAndMunicipioId(Rol rol, Long municipioId);

    List<Usuario> findByRolAndMunicipioIsNull(Rol rol);

    // Destinatarios de avisos: la cuenta de un municipio, o todos los SuperAdmin
    List<Usuario> findByRolAndMunicipioId(Rol rol, Long municipioId);

    List<Usuario> findByRol(Rol rol);
}
