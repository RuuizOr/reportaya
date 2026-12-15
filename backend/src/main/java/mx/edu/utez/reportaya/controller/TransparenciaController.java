package mx.edu.utez.reportaya.controller;

import lombok.RequiredArgsConstructor;
import mx.edu.utez.reportaya.dto.TransparenciaResponse;
import mx.edu.utez.reportaya.service.TransparenciaService;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.Duration;

// Página pública de transparencia: sin iniciar sesión (ver SecurityConfig)
@RestController
@RequestMapping("/api/publico")
@RequiredArgsConstructor
public class TransparenciaController {

    private final TransparenciaService transparenciaService;

    @GetMapping("/transparencia")
    public ResponseEntity<TransparenciaResponse> transparencia() {
        return ResponseEntity.ok()
                .cacheControl(CacheControl.maxAge(Duration.ofMinutes(5)).cachePublic())
                .body(transparenciaService.generar());
    }
}
