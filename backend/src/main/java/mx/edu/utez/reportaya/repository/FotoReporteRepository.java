package mx.edu.utez.reportaya.repository;

import mx.edu.utez.reportaya.dto.FotoResponse;
import mx.edu.utez.reportaya.entity.EtapaFoto;
import mx.edu.utez.reportaya.entity.FotoReporte;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface FotoReporteRepository extends JpaRepository<FotoReporte, Long> {

    // Solo los datos de cada foto, sin cargar la imagen
    @Query("""
            SELECT new mx.edu.utez.reportaya.dto.FotoResponse(f.id, f.etapa, f.fecha, f.usuario.nombre)
            FROM FotoReporte f WHERE f.reporte.id = :reporteId ORDER BY f.fecha ASC
            """)
    List<FotoResponse> listarPorReporte(@Param("reporteId") Long reporteId);

    long countByReporteIdAndEtapa(Long reporteId, EtapaFoto etapa);

    // Al reabrir un reporte, las fotos del arreglo rechazado pasan a DESPUES_ANTERIOR
    @Modifying
    @Query("UPDATE FotoReporte f SET f.etapa = :nueva WHERE f.reporte.id = :reporteId AND f.etapa = :actual")
    int cambiarEtapa(@Param("reporteId") Long reporteId, @Param("actual") EtapaFoto actual, @Param("nueva") EtapaFoto nueva);
}
