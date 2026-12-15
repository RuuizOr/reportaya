package mx.edu.utez.reportaya.dto;

import mx.edu.utez.reportaya.entity.EtapaFoto;

import java.time.LocalDateTime;

// Datos de una foto; la imagen se pide aparte en GET /api/fotos/{id}
public record FotoResponse(Long id, EtapaFoto etapa, LocalDateTime fecha, String subidaPor) {
}
