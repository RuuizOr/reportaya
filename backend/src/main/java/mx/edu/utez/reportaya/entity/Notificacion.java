package mx.edu.utez.reportaya.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

/** Aviso para un usuario (la campana de la barra). */
@Entity
@Table(name = "notificaciones", indexes = @Index(name = "idx_notif_usuario", columnList = "usuario_id, leida"))
@Getter
@Setter
@NoArgsConstructor
public class Notificacion {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "usuario_id", nullable = false)
    private Usuario usuario;

    // Reporte al que lleva el aviso (puede ser null)
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "reporte_id")
    private Reporte reporte;

    @Column(nullable = false, length = 400)
    private String mensaje;

    @Column(nullable = false)
    private Boolean leida = false;

    @Column(nullable = false)
    private LocalDateTime fecha;

    public Notificacion(Usuario usuario, Reporte reporte, String mensaje) {
        this.usuario = usuario;
        this.reporte = reporte;
        this.mensaje = mensaje.length() > 400 ? mensaje.substring(0, 397) + "..." : mensaje;
        this.leida = false;
    }

    @PrePersist
    void prePersist() {
        if (fecha == null) fecha = LocalDateTime.now();
        if (leida == null) leida = false;
    }
}
