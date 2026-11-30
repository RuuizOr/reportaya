package mx.edu.utez.reportaya.repository;

import mx.edu.utez.reportaya.entity.Voto;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface VotoRepository extends JpaRepository<Voto, Long> {

    boolean existsByUsuarioIdAndReporteId(Long usuarioId, Long reporteId);

    Optional<Voto> findByUsuarioIdAndReporteId(Long usuarioId, Long reporteId);

    // Ids de los reportes que votó el usuario (para marcar "ya votaste" en el mapa)
    @Query("SELECT v.reporte.id FROM Voto v WHERE v.usuario.id = :usuarioId")
    List<Long> findReporteIdsByUsuarioId(@Param("usuarioId") Long usuarioId);
}
