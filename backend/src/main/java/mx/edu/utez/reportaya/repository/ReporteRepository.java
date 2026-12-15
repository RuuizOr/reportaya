package mx.edu.utez.reportaya.repository;

import mx.edu.utez.reportaya.entity.EstadoReporte;
import mx.edu.utez.reportaya.entity.Reporte;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface ReporteRepository extends JpaRepository<Reporte, Long>, JpaSpecificationExecutor<Reporte> {

    // Reportes del mapa con filtros opcionales (null = sin filtro)
    @EntityGraph(attributePaths = "usuario")
    @Query("""
            SELECT r FROM Reporte r
            WHERE (:tipo IS NULL OR r.tipo = :tipo)
              AND (:estado IS NULL OR r.estado = :estado)
              AND (:municipioId IS NULL OR r.municipio.id = :municipioId)
            ORDER BY r.fechaCreacion DESC
            """)
    List<Reporte> buscarParaMapa(@Param("tipo") String tipo,
                                 @Param("estado") EstadoReporte estado,
                                 @Param("municipioId") Long municipioId);

    @EntityGraph(attributePaths = "usuario")
    Optional<Reporte> findWithUsuarioById(Long id);

    @EntityGraph(attributePaths = "usuario")
    List<Reporte> findByUsuarioIdOrderByFechaCreacionDesc(Long usuarioId);

    // Candidatos para buscar duplicados: mismo tipo, no resueltos y dentro de una caja aproximada.
    // La distancia exacta se calcula después con Haversine.
    @EntityGraph(attributePaths = "usuario")
    @Query("""
            SELECT r FROM Reporte r
            WHERE r.tipo = :tipo
              AND r.estado <> mx.edu.utez.reportaya.entity.EstadoReporte.RESUELTO
              AND r.latitud BETWEEN :latMin AND :latMax
              AND r.longitud BETWEEN :lngMin AND :lngMax
            """)
    List<Reporte> buscarCandidatosCercanos(@Param("tipo") String tipo,
                                           @Param("latMin") double latMin,
                                           @Param("latMax") double latMax,
                                           @Param("lngMin") double lngMin,
                                           @Param("lngMax") double lngMax);

    long countByEstado(EstadoReporte estado);

    long countByTipo(String tipo);

    // Reportes por autor, para la tabla de ciudadanos del SuperAdmin
    @Query("SELECT r.usuario.id, COUNT(r) FROM Reporte r GROUP BY r.usuario.id")
    List<Object[]> contarPorUsuario();

    boolean existsByTipo(String tipo);

    // Reportes viejos que todavía no tienen municipio (se asignan al arrancar)
    List<Reporte> findByMunicipioIsNull();

    // Resumen por municipio y estado para el SuperAdmin: [municipioId, estado, total]
    @Query("SELECT r.municipio.id, r.estado, COUNT(r) FROM Reporte r WHERE r.municipio IS NOT NULL GROUP BY r.municipio.id, r.estado")
    List<Object[]> contarPorMunicipioYEstado();

    long countByMunicipioIsNull();

    // Transparencia: solo los campos necesarios para contar (sin autor, dirección ni coordenadas)
    @Query("SELECT r.municipio.id, r.tipo, r.estado, r.fechaCreacion, r.fechaActualizacion, r.calificacion FROM Reporte r LEFT JOIN r.municipio")
    List<Object[]> datosPublicos();

    // Transparencia: últimos resueltos [nombre del tipo, municipio, fechaCreacion, fechaActualizacion]
    @Query("""
            SELECT COALESCE(t.nombre, r.tipo), COALESCE(m.nombre, 'Sin municipio'), r.fechaCreacion, r.fechaActualizacion
            FROM Reporte r LEFT JOIN r.municipio m LEFT JOIN TipoIncidencia t ON t.codigo = r.tipo
            WHERE r.estado = mx.edu.utez.reportaya.entity.EstadoReporte.RESUELTO
            ORDER BY r.fechaActualizacion DESC
            """)
    List<Object[]> resueltosRecientes(org.springframework.data.domain.Pageable pageable);

    // Solicitudes de reasignación pendientes por municipio: [municipioId, total]
    @Query("SELECT r.municipio.id, COUNT(r) FROM Reporte r WHERE r.reasignacionSolicitada = true GROUP BY r.municipio.id")
    List<Object[]> contarSolicitudesReasignacion();

    // Cuántos reportes tiene cada tipo: [codigo, total]
    @Query("SELECT r.tipo, COUNT(r) FROM Reporte r GROUP BY r.tipo")
    List<Object[]> contarPorTipo();
}
