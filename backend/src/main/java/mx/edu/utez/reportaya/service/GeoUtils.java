package mx.edu.utez.reportaya.service;

// Utilidades geográficas
public final class GeoUtils {

    private static final double RADIO_TIERRA_METROS = 6_371_000;

    private GeoUtils() {
    }

    /**
     * Fórmula de Haversine: distancia en metros entre dos coordenadas,
     * considerando la curvatura de la Tierra.
     */
    public static double haversine(double lat1, double lng1, double lat2, double lng2) {
        double dLat = Math.toRadians(lat2 - lat1);
        double dLng = Math.toRadians(lng2 - lng1);
        double a = Math.sin(dLat / 2) * Math.sin(dLat / 2)
                + Math.cos(Math.toRadians(lat1)) * Math.cos(Math.toRadians(lat2))
                * Math.sin(dLng / 2) * Math.sin(dLng / 2);
        double c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        return RADIO_TIERRA_METROS * c;
    }
}
