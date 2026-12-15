package mx.edu.utez.reportaya.dto;

import java.time.LocalDateTime;
import java.util.List;

/**
 * Datos públicos de la página de transparencia. Solo números agregados:
 * nunca nombres, correos, direcciones ni coordenadas de los reportes.
 */
public record TransparenciaResponse(
        LocalDateTime generado,
        Resumen estado,
        List<PorMunicipio> municipios,
        List<PorTipo> tipos,
        List<ResueltoReciente> resueltosRecientes
) {
    public record Resumen(long total, long pendientes, long enProceso, long resueltos,
                          Double diasPromedioResolucion, long confirmadosPorVecinos) {
    }

    public record PorMunicipio(Long id, String clave, String nombre, long total, long pendientes, long enProceso,
                               long resueltos, Double diasPromedioResolucion) {
    }

    public record PorTipo(String codigo, String nombre, String color, String icono, long total, long resueltos) {
    }

    // Últimos arreglos: solo tipo, municipio y cuánto tardó
    public record ResueltoReciente(String tipo, String municipio, LocalDateTime resuelto, double dias) {
    }
}
