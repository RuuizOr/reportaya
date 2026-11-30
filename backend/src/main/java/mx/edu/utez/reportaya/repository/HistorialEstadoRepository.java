package mx.edu.utez.reportaya.repository;

import mx.edu.utez.reportaya.entity.HistorialEstado;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface HistorialEstadoRepository extends JpaRepository<HistorialEstado, Long> {

    @EntityGraph(attributePaths = "usuario")
    List<HistorialEstado> findByReporteIdOrderByFechaAsc(Long reporteId);
}
