package mx.edu.utez.reportaya.controller;

import lombok.RequiredArgsConstructor;
import mx.edu.utez.reportaya.dto.NotificacionesResponse;
import mx.edu.utez.reportaya.service.NotificacionService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

// Avisos de la campana (cada usuario solo ve los suyos)
@RestController
@RequestMapping("/api/notificaciones")
@RequiredArgsConstructor
public class NotificacionController {

    private final NotificacionService notificacionService;

    @GetMapping
    public NotificacionesResponse mias() {
        return notificacionService.mias();
    }

    @PatchMapping("/{id}/leida")
    public ResponseEntity<Void> marcarLeida(@PathVariable("id") Long id) {
        notificacionService.marcarLeida(id);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/leidas")
    public ResponseEntity<Void> marcarTodas() {
        notificacionService.marcarTodasLeidas();
        return ResponseEntity.noContent().build();
    }
}
