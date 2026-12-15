package mx.edu.utez.reportaya.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.extern.slf4j.Slf4j;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.io.InputStream;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

/**
 * Límites oficiales de los 36 municipios de Morelos (Marco Geoestadístico de INEGI,
 * publicado por CONABIO, versión 2023). Se cargan una vez al arrancar.
 *
 * - geo/municipios-morelos.geojson: detalle completo, solo para ubicar coordenadas.
 * - geo/municipios-morelos-mapa.geojson: versión simplificada que se manda al mapa.
 *
 * Ubicar un punto: primero se descartan municipios por su rectángulo (bbox) y luego
 * se usa el algoritmo de "ray casting" (punto en polígono) con los anillos reales.
 */
@Slf4j
@Component
public class LimitesMunicipales {

    // Si un punto cae en una franja sin municipio (por redondeo de los límites),
    // se asigna al más cercano siempre que esté a menos de esta distancia.
    private static final double TOLERANCIA_METROS = 150.0;

    /** Un polígono: anillo exterior + huecos, en pares [lng, lat]. */
    private record Poligono(List<double[][]> anillos) {
    }

    private record Area(String clave, String nombre, List<Poligono> poligonos,
                        double minLat, double maxLat, double minLng, double maxLng) {
        boolean enCaja(double lat, double lng, double margen) {
            return lat >= minLat - margen && lat <= maxLat + margen
                    && lng >= minLng - margen && lng <= maxLng + margen;
        }
    }

    private final List<Area> areas = new ArrayList<>();
    private final JsonNode mapa;

    public LimitesMunicipales(ObjectMapper mapper) throws IOException {
        JsonNode completo = leer(mapper, "geo/municipios-morelos.geojson");
        for (JsonNode f : completo.get("features")) {
            areas.add(crearArea(f));
        }
        this.mapa = leer(mapper, "geo/municipios-morelos-mapa.geojson");
        log.info("Límites municipales cargados: {} municipios", areas.size());
    }

    /** Clave y nombre de cada municipio, en el orden del archivo. */
    public Map<String, String> municipios() {
        Map<String, String> m = new LinkedHashMap<>();
        areas.forEach(a -> m.put(a.clave(), a.nombre()));
        return m;
    }

    /** GeoJSON simplificado para dibujar el mapa (propiedades: clave, nombre). */
    public JsonNode geojsonMapa() {
        return mapa;
    }

    /** Clave INEGI del municipio que contiene el punto, o vacío si está fuera de Morelos. */
    public Optional<String> ubicar(double lat, double lng) {
        for (Area a : areas) {
            if (a.enCaja(lat, lng, 0) && contiene(a, lat, lng)) {
                return Optional.of(a.clave());
            }
        }
        // Tolerancia en los bordes: municipio más cercano a menos de 150 m
        double margenGrados = TOLERANCIA_METROS / 111_320.0 * 1.5;
        String mejor = null;
        double mejorDistancia = TOLERANCIA_METROS;
        for (Area a : areas) {
            if (!a.enCaja(lat, lng, margenGrados)) continue;
            double d = distanciaAlBorde(a, lat, lng);
            if (d <= mejorDistancia) {
                mejorDistancia = d;
                mejor = a.clave();
            }
        }
        return Optional.ofNullable(mejor);
    }

    // ===== Geometría =====

    private static boolean contiene(Area a, double lat, double lng) {
        for (Poligono p : a.poligonos()) {
            // Regla par-impar con todos los anillos: así los huecos quedan fuera
            boolean dentro = false;
            for (double[][] anillo : p.anillos()) {
                if (rayCasting(anillo, lng, lat)) dentro = !dentro;
            }
            if (dentro) return true;
        }
        return false;
    }

    private static boolean rayCasting(double[][] anillo, double x, double y) {
        boolean dentro = false;
        for (int i = 0, j = anillo.length - 1; i < anillo.length; j = i++) {
            double xi = anillo[i][0], yi = anillo[i][1];
            double xj = anillo[j][0], yj = anillo[j][1];
            if ((yi > y) != (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) {
                dentro = !dentro;
            }
        }
        return dentro;
    }

    // Distancia mínima (en metros) del punto a cualquier segmento del municipio
    private static double distanciaAlBorde(Area a, double lat, double lng) {
        double kx = 111_320.0 * Math.cos(Math.toRadians(lat)); // metros por grado de longitud
        double ky = 110_574.0;                                   // metros por grado de latitud
        double min = Double.MAX_VALUE;
        for (Poligono p : a.poligonos()) {
            for (double[][] anillo : p.anillos()) {
                for (int i = 0, j = anillo.length - 1; i < anillo.length; j = i++) {
                    double ax = (anillo[j][0] - lng) * kx, ay = (anillo[j][1] - lat) * ky;
                    double bx = (anillo[i][0] - lng) * kx, by = (anillo[i][1] - lat) * ky;
                    double dx = bx - ax, dy = by - ay;
                    double largo = dx * dx + dy * dy;
                    double t = largo == 0 ? 0 : Math.max(0, Math.min(1, -(ax * dx + ay * dy) / largo));
                    double px = ax + t * dx, py = ay + t * dy;
                    min = Math.min(min, Math.sqrt(px * px + py * py));
                }
            }
        }
        return min;
    }

    // ===== Lectura del GeoJSON =====

    private static JsonNode leer(ObjectMapper mapper, String ruta) throws IOException {
        try (InputStream in = new ClassPathResource(ruta).getInputStream()) {
            return mapper.readTree(in);
        }
    }

    private static Area crearArea(JsonNode feature) {
        JsonNode props = feature.get("properties");
        JsonNode geom = feature.get("geometry");
        List<Poligono> poligonos = new ArrayList<>();
        if ("Polygon".equals(geom.get("type").asText())) {
            poligonos.add(leerPoligono(geom.get("coordinates")));
        } else { // MultiPolygon
            for (JsonNode p : geom.get("coordinates")) poligonos.add(leerPoligono(p));
        }
        double minLat = 90, maxLat = -90, minLng = 180, maxLng = -180;
        for (Poligono p : poligonos) {
            for (double[] c : p.anillos().get(0)) {
                minLng = Math.min(minLng, c[0]);
                maxLng = Math.max(maxLng, c[0]);
                minLat = Math.min(minLat, c[1]);
                maxLat = Math.max(maxLat, c[1]);
            }
        }
        return new Area(props.get("clave").asText(), props.get("nombre").asText(), poligonos,
                minLat, maxLat, minLng, maxLng);
    }

    private static Poligono leerPoligono(JsonNode anillosJson) {
        List<double[][]> anillos = new ArrayList<>();
        for (JsonNode anillo : anillosJson) {
            double[][] puntos = new double[anillo.size()][2];
            for (int i = 0; i < anillo.size(); i++) {
                puntos[i][0] = anillo.get(i).get(0).asDouble();
                puntos[i][1] = anillo.get(i).get(1).asDouble();
            }
            anillos.add(puntos);
        }
        return new Poligono(anillos);
    }
}
