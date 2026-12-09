package mx.edu.utez.reportaya.config;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.annotation.Order;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Map;

/**
 * Ajusta bases creadas con versiones anteriores.
 * Hibernate había creado "usuarios.rol" y "reportes.tipo" como ENUM de MySQL, que no aceptan
 * valores nuevos (el rol SUPERADMIN o tipos de incidencia del catálogo). Con ddl-auto=update
 * Hibernate no cambia el tipo de una columna que ya existe, así que se hace aquí.
 * Corre antes que DataSeeder y no hace nada si las columnas ya son VARCHAR.
 */
@Slf4j
@Component
@Order(1)
@RequiredArgsConstructor
public class MigracionEsquema implements CommandLineRunner {

    private final JdbcTemplate jdbc;

    @Override
    public void run(String... args) {
        List<Map<String, Object>> columnas = jdbc.queryForList("""
                SELECT TABLE_NAME, COLUMN_NAME FROM information_schema.COLUMNS
                WHERE TABLE_SCHEMA = DATABASE() AND DATA_TYPE = 'enum'
                  AND ((TABLE_NAME = 'usuarios' AND COLUMN_NAME = 'rol')
                    OR (TABLE_NAME = 'reportes' AND COLUMN_NAME = 'tipo'))
                """);
        for (Map<String, Object> c : columnas) {
            String tabla = String.valueOf(c.get("TABLE_NAME"));
            if ("usuarios".equalsIgnoreCase(tabla)) {
                log.info("Migrando usuarios.rol de ENUM a VARCHAR(20)");
                jdbc.execute("ALTER TABLE usuarios MODIFY rol VARCHAR(20) NOT NULL");
            } else if ("reportes".equalsIgnoreCase(tabla)) {
                log.info("Migrando reportes.tipo de ENUM a VARCHAR(40)");
                jdbc.execute("ALTER TABLE reportes MODIFY tipo VARCHAR(40) NOT NULL");
            }
        }
    }
}
