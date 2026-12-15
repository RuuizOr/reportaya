package mx.edu.utez.reportaya.service;

import lombok.RequiredArgsConstructor;
import mx.edu.utez.reportaya.dto.FotoResponse;
import mx.edu.utez.reportaya.entity.*;
import mx.edu.utez.reportaya.exception.ApiException;
import mx.edu.utez.reportaya.repository.FotoReporteRepository;
import mx.edu.utez.reportaya.repository.ReporteRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.List;

/**
 * Fotos de evidencia:
 * - ANTES: las sube el autor del reporte (máx. 3) mientras no esté resuelto.
 * - DESPUES: las sube el municipio del reporte o el SuperAdmin (máx. 3 por arreglo).
 * Quien puede ver el reporte puede ver sus fotos.
 */
@Service
@RequiredArgsConstructor
public class FotoService {

    public static final int MAX_POR_ETAPA = 3;
    private static final int MAX_BYTES = 3 * 1024 * 1024;

    private final FotoReporteRepository fotoRepository;
    private final ReporteRepository reporteRepository;
    private final UsuarioActualService usuarioActualService;
    private final AlcanceMunicipal alcance;

    public record Imagen(byte[] datos, String contentType) {
    }

    @Transactional
    public FotoResponse subir(Long reporteId, EtapaFoto etapa, MultipartFile archivo) {
        Usuario actual = usuarioActualService.obtener();
        Reporte r = reporteRepository.findWithUsuarioById(reporteId)
                .orElseThrow(() -> ApiException.noEncontrado("El reporte no existe"));

        if (etapa == EtapaFoto.ANTES) {
            if (!r.getUsuario().getId().equals(actual.getId())) {
                throw ApiException.prohibido("Solo quien hizo el reporte puede subir sus fotos");
            }
        } else {
            alcance.verificar(actual, r);
        }
        if (r.getEstado() == EstadoReporte.RESUELTO) {
            throw ApiException.peticionInvalida("El reporte ya está resuelto; ya no se le pueden agregar fotos");
        }
        if (fotoRepository.countByReporteIdAndEtapa(reporteId, etapa) >= MAX_POR_ETAPA) {
            throw ApiException.peticionInvalida("Solo se permiten " + MAX_POR_ETAPA + " fotos");
        }

        byte[] datos = leer(archivo);
        FotoReporte f = new FotoReporte();
        f.setReporte(r);
        f.setEtapa(etapa);
        f.setContentType(tipoDeImagen(datos));
        f.setDatos(datos);
        f.setTamanio(datos.length);
        f.setUsuario(actual);
        f = fotoRepository.save(f);
        return new FotoResponse(f.getId(), f.getEtapa(), f.getFecha(), actual.getNombre());
    }

    @Transactional(readOnly = true)
    public List<FotoResponse> listar(Long reporteId) {
        verificarAcceso(reporteId);
        return fotoRepository.listarPorReporte(reporteId);
    }

    @Transactional(readOnly = true)
    public Imagen imagen(Long fotoId) {
        FotoReporte f = fotoRepository.findById(fotoId)
                .orElseThrow(() -> ApiException.noEncontrado("La foto no existe"));
        verificarAcceso(f.getReporte().getId());
        return new Imagen(f.getDatos(), f.getContentType());
    }

    public long fotosDelArreglo(Long reporteId) {
        return fotoRepository.countByReporteIdAndEtapa(reporteId, EtapaFoto.DESPUES);
    }

    private void verificarAcceso(Long reporteId) {
        Reporte r = reporteRepository.findById(reporteId)
                .orElseThrow(() -> ApiException.noEncontrado("El reporte no existe"));
        alcance.verificar(usuarioActualService.obtener(), r);
    }

    private static byte[] leer(MultipartFile archivo) {
        if (archivo == null || archivo.isEmpty()) {
            throw ApiException.peticionInvalida("Elige una foto");
        }
        if (archivo.getSize() > MAX_BYTES) {
            throw ApiException.peticionInvalida("La foto es muy pesada (máximo 3 MB)");
        }
        try {
            return archivo.getBytes();
        } catch (IOException e) {
            throw ApiException.peticionInvalida("No se pudo leer la foto");
        }
    }

    // Se revisan los primeros bytes del archivo, no la extensión ni lo que diga el navegador
    private static String tipoDeImagen(byte[] d) {
        if (d.length > 3 && (d[0] & 0xFF) == 0xFF && (d[1] & 0xFF) == 0xD8 && (d[2] & 0xFF) == 0xFF) return "image/jpeg";
        if (d.length > 8 && (d[0] & 0xFF) == 0x89 && d[1] == 'P' && d[2] == 'N' && d[3] == 'G') return "image/png";
        if (d.length > 12 && d[0] == 'R' && d[1] == 'I' && d[2] == 'F' && d[3] == 'F'
                && d[8] == 'W' && d[9] == 'E' && d[10] == 'B' && d[11] == 'P') return "image/webp";
        throw ApiException.peticionInvalida("El archivo no es una imagen JPG, PNG o WebP");
    }
}
