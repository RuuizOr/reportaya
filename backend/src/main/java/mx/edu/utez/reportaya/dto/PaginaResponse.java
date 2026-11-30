package mx.edu.utez.reportaya.dto;

import org.springframework.data.domain.Page;

import java.util.List;

// Respuesta paginada simple (evita exponer el objeto Page de Spring)
public record PaginaResponse<T>(
        List<T> contenido,
        int pagina,
        int tamanio,
        long totalElementos,
        int totalPaginas
) {
    public static <T> PaginaResponse<T> from(Page<T> page) {
        return new PaginaResponse<>(page.getContent(), page.getNumber(), page.getSize(),
                page.getTotalElements(), page.getTotalPages());
    }
}
