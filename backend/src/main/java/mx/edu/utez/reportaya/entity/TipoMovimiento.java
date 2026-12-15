package mx.edu.utez.reportaya.entity;

/** Qué pasó en un movimiento del historial de un reporte. */
public enum TipoMovimiento {
    CAMBIO_ESTADO,  // el municipio cambió el estado
    REASIGNACION,   // el SuperAdmin lo pasó a otro municipio
    REAPERTURA,     // el vecino dijo que no quedó bien y se reabrió
    CALIFICACION    // el vecino confirmó que quedó bien
}
