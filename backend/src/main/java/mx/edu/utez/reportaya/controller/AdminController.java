package mx.edu.utez.reportaya.controller;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import mx.edu.utez.reportaya.dto.*;
import mx.edu.utez.reportaya.entity.Rol;
import mx.edu.utez.reportaya.service.AdminUsuarioService;
import mx.edu.utez.reportaya.service.ResumenMunicipiosService;
import mx.edu.utez.reportaya.service.SeguimientoService;
import mx.edu.utez.reportaya.service.TipoIncidenciaService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

// Panel del SUPERADMIN: catálogos que alimentan la app (ver SecurityConfig)
@RestController
@RequestMapping("/api/admin")
@RequiredArgsConstructor
public class AdminController {

    private final TipoIncidenciaService tipoService;
    private final AdminUsuarioService usuarioService;
    private final ResumenMunicipiosService resumenMunicipios;
    private final SeguimientoService seguimientoService;

    // ===== Tipos de incidencia =====

    @GetMapping("/tipos")
    public List<TipoIncidenciaResponse> tipos() {
        return tipoService.listarConTotales();
    }

    @PostMapping("/tipos")
    public ResponseEntity<TipoIncidenciaResponse> crearTipo(@Valid @RequestBody TipoIncidenciaRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED).body(tipoService.crear(req));
    }

    @PutMapping("/tipos/{id}")
    public TipoIncidenciaResponse actualizarTipo(@PathVariable("id") Long id, @Valid @RequestBody TipoIncidenciaRequest req) {
        return tipoService.actualizar(id, req);
    }

    @PatchMapping("/tipos/{id}/activo")
    public TipoIncidenciaResponse activoTipo(@PathVariable("id") Long id, @Valid @RequestBody ActivoRequest req) {
        return tipoService.cambiarActivo(id, req.activo());
    }

    @DeleteMapping("/tipos/{id}")
    public ResponseEntity<Void> eliminarTipo(@PathVariable("id") Long id) {
        tipoService.eliminar(id);
        return ResponseEntity.noContent().build();
    }

    // ===== Usuarios del municipio =====

    // ?rol=MUNICIPIO (por defecto) o ?rol=CIUDADANO
    @GetMapping("/usuarios")
    public List<UsuarioResponse> usuarios(@RequestParam(name = "rol", defaultValue = "MUNICIPIO") Rol rol) {
        return usuarioService.listar(rol);
    }

    @PostMapping("/usuarios")
    public ResponseEntity<UsuarioResponse> crearUsuario(@Valid @RequestBody UsuarioMunicipioRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED).body(usuarioService.crear(req));
    }

    @PutMapping("/usuarios/{id}")
    public UsuarioResponse actualizarUsuario(@PathVariable("id") Long id, @Valid @RequestBody UsuarioMunicipioRequest req) {
        return usuarioService.actualizar(id, req);
    }

    @PatchMapping("/usuarios/{id}/activo")
    public UsuarioResponse activoUsuario(@PathVariable("id") Long id, @Valid @RequestBody ActivoRequest req) {
        return usuarioService.cambiarActivo(id, req.activo());
    }

    // ===== Municipios =====

    // Los 36 municipios con su cuenta y el conteo de reportes por estado
    @GetMapping("/municipios")
    public List<MunicipioResumenResponse> municipios() {
        return resumenMunicipios.listar();
    }

    // ===== Reasignación de reportes =====

    // PATCH /api/admin/reportes/{id}/municipio  body: { municipioId, comentario }
    @PatchMapping("/reportes/{id}/municipio")
    public ReporteResponse reasignar(@PathVariable("id") Long id, @Valid @RequestBody ReasignacionRequest req) {
        return seguimientoService.reasignar(id, req);
    }

    // El SuperAdmin revisó la solicitud y el reporte se queda donde está
    @DeleteMapping("/reportes/{id}/reasignacion")
    public ReporteResponse descartarSolicitud(@PathVariable("id") Long id) {
        return seguimientoService.descartarSolicitud(id);
    }
}
