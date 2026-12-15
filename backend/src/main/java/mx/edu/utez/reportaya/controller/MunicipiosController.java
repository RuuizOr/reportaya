package mx.edu.utez.reportaya.controller;

import com.fasterxml.jackson.databind.JsonNode;
import lombok.RequiredArgsConstructor;
import mx.edu.utez.reportaya.dto.MunicipioResponse;
import mx.edu.utez.reportaya.exception.ApiException;
import mx.edu.utez.reportaya.service.CatalogoMunicipiosService;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.Duration;
import java.util.List;

// Catálogo de los 36 municipios de Morelos (cualquier usuario autenticado)
@RestController
@RequestMapping("/api/municipios")
@RequiredArgsConstructor
public class MunicipiosController {

    private final CatalogoMunicipiosService catalogo;

    @GetMapping
    public List<MunicipioResponse> listar() {
        return catalogo.listar();
    }

    // Límites para dibujar el mapa (GeoJSON). Cambian muy poco: el navegador lo guarda 1 día.
    @GetMapping("/limites")
    public ResponseEntity<JsonNode> limites() {
        return ResponseEntity.ok()
                .cacheControl(CacheControl.maxAge(Duration.ofDays(1)).cachePrivate())
                .body(catalogo.geojson());
    }

    // GET /api/municipios/ubicar?lat=&lng=  → municipio que contiene el punto
    @GetMapping("/ubicar")
    public MunicipioResponse ubicar(@RequestParam("lat") double lat, @RequestParam("lng") double lng) {
        return catalogo.ubicar(lat, lng)
                .map(MunicipioResponse::from)
                .orElseThrow(() -> ApiException.noEncontrado("Ese punto está fuera del estado de Morelos"));
    }
}
