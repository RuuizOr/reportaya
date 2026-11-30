package mx.edu.utez.reportaya.dto;

public record VotoResponse(
        Long reporteId,
        int totalVotos,
        boolean votadoPorMi
) {
}
