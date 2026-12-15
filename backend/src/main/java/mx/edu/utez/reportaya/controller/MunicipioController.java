package mx.edu.utez.reportaya.controller;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import mx.edu.utez.reportaya.dto.*;
import mx.edu.utez.reportaya.entity.EstadoReporte;
import mx.edu.utez.reportaya.service.MunicipioService;
import mx.edu.utez.reportaya.service.SeguimientoService;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;

// Rutas del panel: rol MUNICIPIO (solo su municipio) o SUPERADMIN (todos; ver SecurityConfig)
@RestController
@RequestMapping("/api/municipio")
@RequiredArgsConstructor
public class MunicipioController {

    private final MunicipioService municipioService;
    private final SeguimientoService seguimientoService;

    // GET /api/municipio/reportes?municipio=&reasignacion=true&tipo=&estado=&desde=&hasta=&q=&orden=&page=&size=
    // "municipio" solo lo toma en cuenta el SuperAdmin
    @GetMapping("/reportes")
    public PaginaResponse<ReporteResponse> reportes(
            @RequestParam(name = "municipio", required = false) Long municipio,
            @RequestParam(name = "reasignacion", defaultValue = "false") boolean reasignacion,
            @RequestParam(name = "tipo", required = false) String tipo,
            @RequestParam(name = "estado", required = false) EstadoReporte estado,
            @RequestParam(name = "desde", required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate desde,
            @RequestParam(name = "hasta", required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate hasta,
            @RequestParam(name = "q", required = false) String q,
            @RequestParam(name = "orden", defaultValue = "votos") String orden,
            @RequestParam(name = "page", defaultValue = "0") int page,
            @RequestParam(name = "size", defaultValue = "10") int size) {
        return municipioService.listar(municipio, reasignacion, tipo, estado, desde, hasta, q, orden, page, size);
    }

    // PATCH /api/municipio/reportes/{id}/estado  body: { estadoNuevo, comentario }
    @PatchMapping("/reportes/{id}/estado")
    public HistorialResponse cambiarEstado(@PathVariable("id") Long id, @Valid @RequestBody CambioEstadoRequest req) {
        return municipioService.cambiarEstado(id, req);
    }

    @GetMapping("/estadisticas")
    public EstadisticasResponse estadisticas(@RequestParam(name = "municipio", required = false) Long municipio) {
        return municipioService.estadisticas(municipio);
    }

    // POST /api/municipio/reportes/{id}/reasignacion  body: { motivo } → "este reporte no nos corresponde"
    @PostMapping("/reportes/{id}/reasignacion")
    public ReporteResponse solicitarReasignacion(@PathVariable("id") Long id,
                                                 @Valid @RequestBody SolicitudReasignacionRequest req) {
        return seguimientoService.solicitarReasignacion(id, req);
    }
}
