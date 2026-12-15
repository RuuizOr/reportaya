package mx.edu.utez.reportaya.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;
import lombok.RequiredArgsConstructor;
import mx.edu.utez.reportaya.dto.MunicipioResponse;
import mx.edu.utez.reportaya.entity.Municipio;
import mx.edu.utez.reportaya.exception.ApiException;
import mx.edu.utez.reportaya.repository.MunicipioRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

/**
 * Catálogo de municipios (tabla) unido con sus límites geográficos.
 * Es quien decide a qué municipio pertenece una coordenada.
 */
@Service
@RequiredArgsConstructor
public class CatalogoMunicipiosService {

    private final MunicipioRepository municipioRepository;
    private final LimitesMunicipales limites;
    private final ObjectMapper mapper;

    // GeoJSON del mapa con el id de la BD en cada municipio (se arma una sola vez)
    private volatile JsonNode geojsonConIds;

    /** Crea en la tabla los municipios que falten (los 36 la primera vez). */
    @Transactional
    public int sincronizar() {
        int nuevos = 0;
        for (Map.Entry<String, String> e : limites.municipios().entrySet()) {
            Optional<Municipio> existente = municipioRepository.findByClave(e.getKey());
            if (existente.isEmpty()) {
                municipioRepository.save(new Municipio(e.getKey(), e.getValue()));
                nuevos++;
            } else if (!existente.get().getNombre().equals(e.getValue())) {
                existente.get().setNombre(e.getValue());
            }
        }
        geojsonConIds = null;
        return nuevos;
    }

    @Transactional(readOnly = true)
    public List<MunicipioResponse> listar() {
        return municipioRepository.findAllByOrderByNombreAsc().stream().map(MunicipioResponse::from).toList();
    }

    @Transactional(readOnly = true)
    public Municipio buscar(Long id) {
        return municipioRepository.findById(id)
                .orElseThrow(() -> ApiException.peticionInvalida("El municipio no existe"));
    }

    /** Municipio que contiene la coordenada, o vacío si está fuera de Morelos. */
    @Transactional(readOnly = true)
    public Optional<Municipio> ubicar(double lat, double lng) {
        return limites.ubicar(lat, lng).flatMap(municipioRepository::findByClave);
    }

    /** Igual que ubicar, pero con error claro si el punto no está en Morelos. */
    @Transactional(readOnly = true)
    public Municipio ubicarObligatorio(double lat, double lng) {
        return ubicar(lat, lng).orElseThrow(() -> ApiException.peticionInvalida(
                "La ubicación está fuera del estado de Morelos. Marca un punto dentro de alguno de sus municipios."));
    }

    /** GeoJSON simplificado para el mapa, con id, clave y nombre en cada municipio. */
    @Transactional(readOnly = true)
    public JsonNode geojson() {
        JsonNode cache = geojsonConIds;
        if (cache != null) return cache;
        Map<String, Long> ids = new HashMap<>();
        municipioRepository.findAll().forEach(m -> ids.put(m.getClave(), m.getId()));
        JsonNode copia = limites.geojsonMapa().deepCopy();
        for (JsonNode f : copia.get("features")) {
            ObjectNode props = (ObjectNode) f.get("properties");
            props.put("id", ids.get(props.get("clave").asText()));
        }
        geojsonConIds = copia;
        return copia;
    }
}
