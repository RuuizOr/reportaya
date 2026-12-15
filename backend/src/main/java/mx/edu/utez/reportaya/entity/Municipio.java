package mx.edu.utez.reportaya.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Uno de los 36 municipios de Morelos.
 * La clave es la del Marco Geoestadístico de INEGI (CVEGEO, ej. 17007 = Cuernavaca)
 * y es la que une la tabla con los límites geográficos de resources/geo.
 */
@Entity
@Table(name = "municipios")
@Getter
@Setter
@NoArgsConstructor
public class Municipio {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 5)
    private String clave;

    @Column(nullable = false, length = 80)
    private String nombre;

    public Municipio(String clave, String nombre) {
        this.clave = clave;
        this.nombre = nombre;
    }
}
