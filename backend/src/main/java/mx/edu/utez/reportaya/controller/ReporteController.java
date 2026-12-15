package mx.edu.utez.reportaya.controller;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import mx.edu.utez.reportaya.dto.*;
import mx.edu.utez.reportaya.entity.EstadoReporte;
import mx.edu.utez.reportaya.service.ReporteService;
import mx.edu.utez.reportaya.service.SeguimientoService;
import mx.edu.utez.reportaya.service.VotoService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/reportes")
@RequiredArgsConstructor
public class ReporteController {

    private final ReporteService reporteService;
    private final VotoService votoService;
    private final SeguimientoService seguimientoService;

    // GET /api/reportes?tipo=&estado=&municipio=
    // Una cuenta MUNICIPIO siempre recibe solo los de su municipio.
    @GetMapping
    public List<ReporteResponse> listar(@RequestParam(name = "tipo", required = false) String tipo,
                                        @RequestParam(name = "estado", required = false) EstadoReporte estado,
                                        @RequestParam(name = "municipio", required = false) Long municipio) {
        return reporteService.listarParaMapa(tipo == null || tipo.isBlank() ? null : tipo, estado, municipio);
    }

    // GET /api/reportes/cercanos?lat=&lng=&tipo=
    @GetMapping("/cercanos")
    public List<ReporteCercanoResponse> cercanos(@RequestParam("lat") double lat,
                                                 @RequestParam("lng") double lng,
                                                 @RequestParam("tipo") String tipo) {
        return reporteService.buscarCercanos(lat, lng, tipo);
    }

    // GET /api/reportes/mios (solo CIUDADANO)
    @GetMapping("/mios")
    public List<ReporteResponse> mios() {
        return reporteService.misReportes();
    }

    @GetMapping("/{id}")
    public ReporteResponse detalle(@PathVariable("id") Long id) {
        return reporteService.obtenerDetalle(id);
    }

    @GetMapping("/{id}/historial")
    public List<HistorialResponse> historial(@PathVariable("id") Long id) {
        return reporteService.historial(id);
    }

    // POST /api/reportes (solo CIUDADANO)
    @PostMapping
    public ResponseEntity<ReporteResponse> crear(@Valid @RequestBody ReporteRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED).body(reporteService.crear(req));
    }

    // POST /api/reportes/{id}/votos (solo CIUDADANO)
    @PostMapping("/{id}/votos")
    public VotoResponse votar(@PathVariable("id") Long id) {
        return votoService.votar(id);
    }

    // DELETE /api/reportes/{id}/votos (solo CIUDADANO)
    @DeleteMapping("/{id}/votos")
    public VotoResponse quitarVoto(@PathVariable("id") Long id) {
        return votoService.quitarVoto(id);
    }

    // POST /api/reportes/{id}/calificacion (solo el autor) body: { quedoBien, comentario }
    @PostMapping("/{id}/calificacion")
    public ReporteResponse calificar(@PathVariable("id") Long id, @Valid @RequestBody CalificacionRequest req) {
        return seguimientoService.calificar(id, req);
    }
}
