package mx.edu.utez.reportaya.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.LocalDateTime;

/**
 * Foto de evidencia de un reporte. Se guarda en la base de datos (LONGBLOB) para que
 * sobreviva a cada despliegue de los contenedores sin necesitar un volumen aparte.
 * El navegador la comprime antes de subirla (máx. ~1280 px), así que pesa pocos cientos de KB.
 */
@Entity
@Table(name = "fotos_reporte", indexes = @Index(name = "idx_foto_reporte", columnList = "reporte_id, etapa"))
@Getter
@Setter
@NoArgsConstructor
public class FotoReporte {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "reporte_id", nullable = false)
    private Reporte reporte;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(nullable = false, length = 20)
    private EtapaFoto etapa;

    @Column(name = "content_type", nullable = false, length = 30)
    private String contentType;

    @Lob
    @Basic(fetch = FetchType.LAZY)
    @Column(nullable = false, columnDefinition = "LONGBLOB")
    private byte[] datos;

    @Column(nullable = false)
    private Integer tamanio;

    @Column(nullable = false)
    private LocalDateTime fecha;

    // Quien la subió (vecino o municipio)
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "usuario_id", nullable = false)
    private Usuario usuario;

    @PrePersist
    void prePersist() {
        if (fecha == null) fecha = LocalDateTime.now();
    }
}
