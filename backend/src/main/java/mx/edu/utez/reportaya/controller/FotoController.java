package mx.edu.utez.reportaya.controller;

import lombok.RequiredArgsConstructor;
import mx.edu.utez.reportaya.dto.FotoResponse;
import mx.edu.utez.reportaya.entity.EtapaFoto;
import mx.edu.utez.reportaya.service.FotoService;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.time.Duration;
import java.util.List;

// Fotos de evidencia (la regla de quién puede subir cada etapa está en FotoService)
@RestController
@RequiredArgsConstructor
public class FotoController {

    private final FotoService fotoService;

    @GetMapping("/api/reportes/{id}/fotos")
    public List<FotoResponse> listar(@PathVariable("id") Long id) {
        return fotoService.listar(id);
    }

    // Vecino: fotos de cómo estaba la falla (multipart, campo "foto")
    @PostMapping(value = "/api/reportes/{id}/fotos", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<FotoResponse> subirAntes(@PathVariable("id") Long id, @RequestParam("foto") MultipartFile foto) {
        return ResponseEntity.status(HttpStatus.CREATED).body(fotoService.subir(id, EtapaFoto.ANTES, foto));
    }

    // Municipio o SuperAdmin: fotos del trabajo terminado
    @PostMapping(value = "/api/municipio/reportes/{id}/fotos", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<FotoResponse> subirDespues(@PathVariable("id") Long id, @RequestParam("foto") MultipartFile foto) {
        return ResponseEntity.status(HttpStatus.CREATED).body(fotoService.subir(id, EtapaFoto.DESPUES, foto));
    }

    @GetMapping("/api/fotos/{id}")
    public ResponseEntity<byte[]> imagen(@PathVariable("id") Long id) {
        FotoService.Imagen img = fotoService.imagen(id);
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(img.contentType()))
                .cacheControl(CacheControl.maxAge(Duration.ofDays(7)).cachePrivate())
                .body(img.datos());
    }
}
