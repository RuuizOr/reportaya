package mx.edu.utez.reportaya.controller;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import mx.edu.utez.reportaya.dto.*;
import mx.edu.utez.reportaya.entity.EstadoReporte;
import mx.edu.utez.reportaya.entity.TipoIncidencia;
import mx.edu.utez.reportaya.service.MunicipioService;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;

// Todas las rutas requieren el rol MUNICIPIO (ver SecurityConfig)
@RestController
@RequestMapping("/api/municipio")
@RequiredArgsConstructor
public class MunicipioController {

    private final MunicipioService municipioService;

    // GET /api/municipio/reportes?tipo=&estado=&desde=&hasta=&q=&orden=&page=&size=
    @GetMapping("/reportes")
    public PaginaResponse<ReporteResponse> reportes(
            @RequestParam(name = "tipo", required = false) TipoIncidencia tipo,
            @RequestParam(name = "estado", required = false) EstadoReporte estado,
            @RequestParam(name = "desde", required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate desde,
            @RequestParam(name = "hasta", required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate hasta,
            @RequestParam(name = "q", required = false) String q,
            @RequestParam(name = "orden", defaultValue = "votos") String orden,
            @RequestParam(name = "page", defaultValue = "0") int page,
            @RequestParam(name = "size", defaultValue = "10") int size) {
        return municipioService.listar(tipo, estado, desde, hasta, q, orden, page, size);
    }

    // PATCH /api/municipio/reportes/{id}/estado  body: { estadoNuevo, comentario }
    @PatchMapping("/reportes/{id}/estado")
    public HistorialResponse cambiarEstado(@PathVariable("id") Long id, @Valid @RequestBody CambioEstadoRequest req) {
        return municipioService.cambiarEstado(id, req);
    }

    @GetMapping("/estadisticas")
    public EstadisticasResponse estadisticas() {
        return municipioService.estadisticas();
    }
}
