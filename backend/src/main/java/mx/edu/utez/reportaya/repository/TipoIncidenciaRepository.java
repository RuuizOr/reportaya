package mx.edu.utez.reportaya.repository;

import mx.edu.utez.reportaya.entity.TipoIncidencia;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface TipoIncidenciaRepository extends JpaRepository<TipoIncidencia, Long> {

    List<TipoIncidencia> findAllByOrderByNombreAsc();

    Optional<TipoIncidencia> findByCodigo(String codigo);

    boolean existsByCodigo(String codigo);

    boolean existsByNombreIgnoreCase(String nombre);

    boolean existsByNombreIgnoreCaseAndIdNot(String nombre, Long id);
}
