package mx.edu.utez.reportaya.service;

import lombok.RequiredArgsConstructor;
import mx.edu.utez.reportaya.dto.VotoResponse;
import mx.edu.utez.reportaya.entity.EstadoReporte;
import mx.edu.utez.reportaya.entity.Reporte;
import mx.edu.utez.reportaya.entity.Usuario;
import mx.edu.utez.reportaya.entity.Voto;
import mx.edu.utez.reportaya.exception.ApiException;
import mx.edu.utez.reportaya.repository.ReporteRepository;
import mx.edu.utez.reportaya.repository.VotoRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class VotoService {

    private final VotoRepository votoRepository;
    private final ReporteRepository reporteRepository;
    private final UsuarioActualService usuarioActualService;

    @Transactional
    public VotoResponse votar(Long reporteId) {
        Usuario actual = usuarioActualService.obtener();
        Reporte r = reporteRepository.findWithUsuarioById(reporteId)
                .orElseThrow(() -> ApiException.noEncontrado("El reporte no existe"));

        if (r.getUsuario().getId().equals(actual.getId())) {
            throw ApiException.peticionInvalida("No puedes votar por tu propio reporte");
        }
        if (r.getEstado() == EstadoReporte.RESUELTO) {
            throw ApiException.peticionInvalida("No se puede votar por un reporte resuelto");
        }
        if (votoRepository.existsByUsuarioIdAndReporteId(actual.getId(), reporteId)) {
            throw ApiException.conflicto("Ya votaste por este reporte");
        }

        votoRepository.save(new Voto(actual, r));
        r.setTotalVotos(r.getTotalVotos() + 1);
        return new VotoResponse(r.getId(), r.getTotalVotos(), true);
    }

    @Transactional
    public VotoResponse quitarVoto(Long reporteId) {
        Usuario actual = usuarioActualService.obtener();
        Reporte r = reporteRepository.findById(reporteId)
                .orElseThrow(() -> ApiException.noEncontrado("El reporte no existe"));

        Voto voto = votoRepository.findByUsuarioIdAndReporteId(actual.getId(), reporteId)
                .orElseThrow(() -> ApiException.peticionInvalida("No has votado por este reporte"));

        votoRepository.delete(voto);
        r.setTotalVotos(Math.max(0, r.getTotalVotos() - 1));
        return new VotoResponse(r.getId(), r.getTotalVotos(), false);
    }
}
