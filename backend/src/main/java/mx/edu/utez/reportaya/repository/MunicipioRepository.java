package mx.edu.utez.reportaya.repository;

import mx.edu.utez.reportaya.entity.Municipio;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface MunicipioRepository extends JpaRepository<Municipio, Long> {

    Optional<Municipio> findByClave(String clave);

    List<Municipio> findAllByOrderByNombreAsc();
}
