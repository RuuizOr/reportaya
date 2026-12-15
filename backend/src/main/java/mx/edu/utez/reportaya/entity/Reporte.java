package mx.edu.utez.reportaya.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

@Entity
@Table(name = "reportes", indexes = {
        @Index(name = "idx_reporte_tipo_estado", columnList = "tipo, estado"),
        @Index(name = "idx_reporte_votos", columnList = "total_votos"),
        @Index(name = "idx_reporte_municipio_estado", columnList = "municipio_id, estado")
})
@Getter
@Setter
@NoArgsConstructor
public class Reporte {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // Código del tipo de incidencia del catálogo (ej. BACHE)
    @Column(nullable = false, length = 40)
    private String tipo;

    @Column(nullable = false, length = 500)
    private String descripcion;

    @Column(nullable = false)
    private Double latitud;

    @Column(nullable = false)
    private Double longitud;

    @Column(length = 255)
    private String direccion;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private EstadoReporte estado = EstadoReporte.PENDIENTE;

    // Contador desnormalizado para ordenar rápido por prioridad
    @Column(name = "total_votos", nullable = false)
    private Integer totalVotos = 0;

    @Column(name = "fecha_creacion", nullable = false)
    private LocalDateTime fechaCreacion;

    @Column(name = "fecha_actualizacion", nullable = false)
    private LocalDateTime fechaActualizacion;

    // Municipio al que pertenece la ubicación. Lo asigna el backend con las coordenadas,
    // nunca el ciudadano. Solo puede ser null en reportes viejos fuera de Morelos.
    @ManyToOne
    @JoinColumn(name = "municipio_id")
    private Municipio municipio;

    // Calificación del vecino al resolverse: null (sin calificar) o "POSITIVA".
    // Si dice que no quedó bien, el reporte se reabre y esto vuelve a null.
    @Column(length = 20)
    private String calificacion;

    // Cuántas veces el vecino lo reabrió (null en reportes viejos = 0)
    @Column(name = "veces_reabierto")
    private Integer vecesReabierto;

    // El municipio indicó que el reporte no le corresponde; lo revisa el SuperAdmin
    @Column(name = "reasignacion_solicitada")
    private Boolean reasignacionSolicitada;

    @Column(name = "motivo_reasignacion", length = 300)
    private String motivoReasignacion;

    // Autor del reporte
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "usuario_id", nullable = false)
    private Usuario usuario;

    @PrePersist
    void prePersist() {
        LocalDateTime ahora = LocalDateTime.now();
        if (fechaCreacion == null) fechaCreacion = ahora;
        if (fechaActualizacion == null) fechaActualizacion = fechaCreacion;
        if (estado == null) estado = EstadoReporte.PENDIENTE;
        if (totalVotos == null) totalVotos = 0;
    }
}
