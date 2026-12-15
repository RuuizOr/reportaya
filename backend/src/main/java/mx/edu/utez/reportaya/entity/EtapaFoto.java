package mx.edu.utez.reportaya.entity;

/** Momento al que pertenece una foto de un reporte. */
public enum EtapaFoto {
    ANTES,            // la sube el vecino al reportar
    DESPUES,          // la sube el municipio al resolver
    DESPUES_ANTERIOR  // foto de un arreglo que el vecino rechazó (el reporte se reabrió)
}
