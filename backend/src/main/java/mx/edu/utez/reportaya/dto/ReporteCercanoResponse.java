package mx.edu.utez.reportaya.dto;

public record ReporteCercanoResponse(
        ReporteResponse reporte,
        double distanciaMetros
) {
}
