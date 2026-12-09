package mx.edu.utez.reportaya.service;

import lombok.RequiredArgsConstructor;
import mx.edu.utez.reportaya.dto.TipoIncidenciaRequest;
import mx.edu.utez.reportaya.dto.TipoIncidenciaResponse;
import mx.edu.utez.reportaya.entity.TipoIncidencia;
import mx.edu.utez.reportaya.exception.ApiException;
import mx.edu.utez.reportaya.repository.ReporteRepository;
import mx.edu.utez.reportaya.repository.TipoIncidenciaRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.text.Normalizer;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

// CRUD del catálogo de tipos de incidencia
@Service
@RequiredArgsConstructor
public class TipoIncidenciaService {

    private final TipoIncidenciaRepository tipoRepository;
    private final ReporteRepository reporteRepository;

    // Todos los tipos (activos e inactivos): el mapa los necesita para pintar reportes viejos
    @Transactional(readOnly = true)
    public List<TipoIncidenciaResponse> listar() {
        return tipoRepository.findAllByOrderByNombreAsc().stream()
                .map(t -> TipoIncidenciaResponse.from(t, null))
                .toList();
    }

    // Versión del panel: incluye cuántos reportes usan cada tipo
    @Transactional(readOnly = true)
    public List<TipoIncidenciaResponse> listarConTotales() {
        Map<String, Long> totales = new HashMap<>();
        for (Object[] fila : reporteRepository.contarPorTipo()) {
            totales.put((String) fila[0], (Long) fila[1]);
        }
        return tipoRepository.findAllByOrderByNombreAsc().stream()
                .map(t -> TipoIncidenciaResponse.from(t, totales.getOrDefault(t.getCodigo(), 0L)))
                .toList();
    }

    @Transactional
    public TipoIncidenciaResponse crear(TipoIncidenciaRequest req) {
        String nombre = req.nombre().trim();
        if (tipoRepository.existsByNombreIgnoreCase(nombre)) {
            throw ApiException.conflicto("Ya existe un tipo de incidencia con ese nombre");
        }
        TipoIncidencia t = new TipoIncidencia(generarCodigo(nombre), nombre,
                req.color().toUpperCase(Locale.ROOT), req.icono());
        return TipoIncidenciaResponse.from(tipoRepository.save(t), 0L);
    }

    // El código no cambia al editar, para no romper los reportes que ya lo usan
    @Transactional
    public TipoIncidenciaResponse actualizar(Long id, TipoIncidenciaRequest req) {
        TipoIncidencia t = buscar(id);
        String nombre = req.nombre().trim();
        if (tipoRepository.existsByNombreIgnoreCaseAndIdNot(nombre, id)) {
            throw ApiException.conflicto("Ya existe un tipo de incidencia con ese nombre");
        }
        t.setNombre(nombre);
        t.setColor(req.color().toUpperCase(Locale.ROOT));
        t.setIcono(req.icono());
        return TipoIncidenciaResponse.from(t, reporteRepository.countByTipo(t.getCodigo()));
    }

    @Transactional
    public TipoIncidenciaResponse cambiarActivo(Long id, boolean activo) {
        TipoIncidencia t = buscar(id);
        t.setActivo(activo);
        return TipoIncidenciaResponse.from(t, reporteRepository.countByTipo(t.getCodigo()));
    }

    // Solo se puede borrar si ningún reporte lo usa; si no, se desactiva
    @Transactional
    public void eliminar(Long id) {
        TipoIncidencia t = buscar(id);
        if (reporteRepository.existsByTipo(t.getCodigo())) {
            throw ApiException.conflicto("Este tipo tiene reportes registrados. Desactívalo en lugar de eliminarlo");
        }
        tipoRepository.delete(t);
    }

    // Lo usa ReporteService al crear un reporte
    @Transactional(readOnly = true)
    public void validarParaNuevoReporte(String codigo) {
        TipoIncidencia t = tipoRepository.findByCodigo(codigo)
                .orElseThrow(() -> ApiException.peticionInvalida("El tipo de incidencia no existe"));
        if (!Boolean.TRUE.equals(t.getActivo())) {
            throw ApiException.peticionInvalida("Ese tipo de incidencia ya no recibe reportes nuevos");
        }
    }

    private TipoIncidencia buscar(Long id) {
        return tipoRepository.findById(id)
                .orElseThrow(() -> ApiException.noEncontrado("El tipo de incidencia no existe"));
    }

    // "Árbol caído" -> "ARBOL_CAIDO" (y ARBOL_CAIDO_2 si ya existe)
    private String generarCodigo(String nombre) {
        String base = Normalizer.normalize(nombre, Normalizer.Form.NFD)
                .replaceAll("\\p{M}", "")
                .toUpperCase(Locale.ROOT)
                .replaceAll("[^A-Z0-9]+", "_")
                .replaceAll("^_+|_+$", "");
        if (base.isEmpty()) base = "TIPO";
        if (base.length() > 34) base = base.substring(0, 34);
        String codigo = base;
        int n = 2;
        while (tipoRepository.existsByCodigo(codigo)) {
            codigo = base + "_" + n++;
        }
        return codigo;
    }
}
