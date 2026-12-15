package mx.edu.utez.reportaya.service;

import lombok.RequiredArgsConstructor;
import mx.edu.utez.reportaya.dto.TransparenciaResponse;
import mx.edu.utez.reportaya.dto.TransparenciaResponse.*;
import mx.edu.utez.reportaya.entity.EstadoReporte;
import mx.edu.utez.reportaya.entity.Municipio;
import mx.edu.utez.reportaya.entity.TipoIncidencia;
import mx.edu.utez.reportaya.repository.MunicipioRepository;
import mx.edu.utez.reportaya.repository.ReporteRepository;
import mx.edu.utez.reportaya.repository.TipoIncidenciaRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.LocalDateTime;
import java.util.*;

/**
 * Página pública: cuántos reportes hay por municipio y cuántos se resolvieron.
 * El tiempo de resolución es de la creación del reporte a su último cambio
 * (en un reporte resuelto, ese cambio es cuando se resolvió).
 */
@Service
@RequiredArgsConstructor
public class TransparenciaService {

    private static final int RECIENTES = 8;

    private final ReporteRepository reporteRepository;
    private final MunicipioRepository municipioRepository;
    private final TipoIncidenciaRepository tipoRepository;

    @Transactional(readOnly = true)
    public TransparenciaResponse generar() {
        // [municipioId, tipo, estado, fechaCreacion, fechaActualizacion, calificacion]
        List<Object[]> filas = reporteRepository.datosPublicos();

        Map<Long, long[]> porMunicipio = new HashMap<>();      // pendientes, enProceso, resueltos
        Map<Long, List<Double>> diasMunicipio = new HashMap<>();
        Map<String, long[]> porTipo = new HashMap<>();         // total, resueltos
        List<Double> diasTodos = new ArrayList<>();
        long[] global = new long[3];
        long confirmados = 0;

        for (Object[] f : filas) {
            Long municipioId = (Long) f[0];
            String tipo = (String) f[1];
            EstadoReporte estado = (EstadoReporte) f[2];
            int i = estado.ordinal(); // PENDIENTE, EN_PROCESO, RESUELTO
            global[i]++;
            if (municipioId != null) porMunicipio.computeIfAbsent(municipioId, k -> new long[3])[i]++;
            long[] t = porTipo.computeIfAbsent(tipo, k -> new long[2]);
            t[0]++;
            if (estado == EstadoReporte.RESUELTO) {
                t[1]++;
                double dias = dias((LocalDateTime) f[3], (LocalDateTime) f[4]);
                diasTodos.add(dias);
                if (municipioId != null) diasMunicipio.computeIfAbsent(municipioId, k -> new ArrayList<>()).add(dias);
                if ("POSITIVA".equals(f[5])) confirmados++;
            }
        }

        List<PorMunicipio> municipios = new ArrayList<>();
        for (Municipio m : municipioRepository.findAllByOrderByNombreAsc()) {
            long[] c = porMunicipio.getOrDefault(m.getId(), new long[3]);
            municipios.add(new PorMunicipio(m.getId(), m.getClave(), m.getNombre(), c[0] + c[1] + c[2],
                    c[0], c[1], c[2], promedio(diasMunicipio.get(m.getId()))));
        }

        List<PorTipo> tipos = new ArrayList<>();
        for (TipoIncidencia t : tipoRepository.findAllByOrderByNombreAsc()) {
            long[] c = porTipo.getOrDefault(t.getCodigo(), new long[2]);
            if (c[0] == 0 && !Boolean.TRUE.equals(t.getActivo())) continue;
            tipos.add(new PorTipo(t.getCodigo(), t.getNombre(), t.getColor(), t.getIcono(), c[0], c[1]));
        }
        tipos.sort(Comparator.comparingLong(PorTipo::total).reversed());

        List<ResueltoReciente> recientes = reporteRepository.resueltosRecientes(
                        org.springframework.data.domain.PageRequest.of(0, RECIENTES)).stream()
                .map(f -> new ResueltoReciente((String) f[0], (String) f[1], (LocalDateTime) f[3],
                        redondear(dias((LocalDateTime) f[2], (LocalDateTime) f[3]))))
                .toList();

        return new TransparenciaResponse(LocalDateTime.now(),
                new Resumen(global[0] + global[1] + global[2], global[0], global[1], global[2],
                        promedio(diasTodos), confirmados),
                municipios, tipos, recientes);
    }

    private static double dias(LocalDateTime desde, LocalDateTime hasta) {
        return Math.max(0, Duration.between(desde, hasta).toMinutes() / 1440.0);
    }

    private static Double promedio(List<Double> valores) {
        if (valores == null || valores.isEmpty()) return null;
        return redondear(valores.stream().mapToDouble(Double::doubleValue).average().orElse(0));
    }

    private static double redondear(double v) {
        return Math.round(v * 10) / 10.0;
    }
}
