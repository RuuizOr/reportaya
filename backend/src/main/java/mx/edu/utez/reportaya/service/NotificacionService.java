package mx.edu.utez.reportaya.service;

import lombok.RequiredArgsConstructor;
import mx.edu.utez.reportaya.dto.NotificacionResponse;
import mx.edu.utez.reportaya.dto.NotificacionesResponse;
import mx.edu.utez.reportaya.entity.Notificacion;
import mx.edu.utez.reportaya.entity.Reporte;
import mx.edu.utez.reportaya.entity.Rol;
import mx.edu.utez.reportaya.entity.Usuario;
import mx.edu.utez.reportaya.exception.ApiException;
import mx.edu.utez.reportaya.repository.NotificacionRepository;
import mx.edu.utez.reportaya.repository.UsuarioRepository;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Avisos de la campana. Se crean dentro de la misma transacción que el cambio que los provoca. */
@Service
@RequiredArgsConstructor
public class NotificacionService {

    private static final int RECIENTES = 30;

    private final NotificacionRepository notificacionRepository;
    private final UsuarioRepository usuarioRepository;
    private final UsuarioActualService usuarioActualService;

    public void avisar(Usuario usuario, Reporte reporte, String mensaje) {
        notificacionRepository.save(new Notificacion(usuario, reporte, mensaje));
    }

    /** Avisa a la cuenta del municipio dueño del reporte (si tiene). */
    public void avisarMunicipio(Reporte reporte, String mensaje) {
        if (reporte.getMunicipio() == null) return;
        usuarioRepository.findByRolAndMunicipioId(Rol.MUNICIPIO, reporte.getMunicipio().getId())
                .forEach(u -> avisar(u, reporte, mensaje));
    }

    public void avisarSuperAdmins(Reporte reporte, String mensaje) {
        usuarioRepository.findByRol(Rol.SUPERADMIN).forEach(u -> avisar(u, reporte, mensaje));
    }

    @Transactional(readOnly = true)
    public NotificacionesResponse mias() {
        Usuario actual = usuarioActualService.obtener();
        return new NotificacionesResponse(
                notificacionRepository.countByUsuarioIdAndLeidaFalse(actual.getId()),
                notificacionRepository.findByUsuarioIdOrderByFechaDesc(actual.getId(), PageRequest.of(0, RECIENTES))
                        .stream().map(NotificacionResponse::from).toList());
    }

    @Transactional
    public void marcarLeida(Long id) {
        Usuario actual = usuarioActualService.obtener();
        Notificacion n = notificacionRepository.findById(id)
                .filter(x -> x.getUsuario().getId().equals(actual.getId()))
                .orElseThrow(() -> ApiException.noEncontrado("El aviso no existe"));
        n.setLeida(true);
    }

    @Transactional
    public void marcarTodasLeidas() {
        notificacionRepository.marcarTodasLeidas(usuarioActualService.obtener().getId());
    }
}
