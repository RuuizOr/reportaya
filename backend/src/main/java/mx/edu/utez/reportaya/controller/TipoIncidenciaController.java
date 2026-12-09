package mx.edu.utez.reportaya.controller;

import lombok.RequiredArgsConstructor;
import mx.edu.utez.reportaya.dto.TipoIncidenciaResponse;
import mx.edu.utez.reportaya.service.TipoIncidenciaService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

// Catálogo de tipos para cualquier usuario con sesión (mapa, filtros, nuevo reporte)
@RestController
@RequestMapping("/api/tipos")
@RequiredArgsConstructor
public class TipoIncidenciaController {

    private final TipoIncidenciaService tipoService;

    @GetMapping
    public List<TipoIncidenciaResponse> listar() {
        return tipoService.listar();
    }
}
