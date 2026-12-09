package mx.edu.utez.reportaya.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;
import java.util.List;

/**
 * Catálogo de tipos de incidencia (bache, fuga de agua, luminaria...).
 * Lo administra el SUPERADMIN. Los reportes guardan el "codigo" del tipo.
 */
@Entity
@Table(name = "tipos_incidencia")
@Getter
@Setter
@NoArgsConstructor
public class TipoIncidencia {

    // Íconos disponibles para el pin del mapa (el frontend tiene un dibujo para cada uno)
    public static final List<String> ICONOS = List.of(
            "ALERTA", "GOTA", "FOCO", "BASURA", "ARBOL", "SEMAFORO", "CONO", "PIN");

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // Identificador estable que se guarda en cada reporte (no cambia al editar el nombre)
    @Column(nullable = false, unique = true, length = 40)
    private String codigo;

    @Column(nullable = false, length = 60)
    private String nombre;

    // Color del pin en formato #RRGGBB
    @Column(nullable = false, length = 7)
    private String color;

    @Column(nullable = false, length = 20)
    private String icono;

    // Un tipo inactivo ya no aparece al crear reportes, pero sus reportes siguen en el mapa
    @Column(nullable = false)
    private Boolean activo = true;

    @Column(name = "fecha_creacion", nullable = false)
    private LocalDateTime fechaCreacion;

    public TipoIncidencia(String codigo, String nombre, String color, String icono) {
        this.codigo = codigo;
        this.nombre = nombre;
        this.color = color;
        this.icono = icono;
        this.activo = true;
    }

    @PrePersist
    void prePersist() {
        if (fechaCreacion == null) fechaCreacion = LocalDateTime.now();
        if (activo == null) activo = true;
    }
}
