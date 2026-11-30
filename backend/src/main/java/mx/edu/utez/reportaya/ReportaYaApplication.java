package mx.edu.utez.reportaya;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

import java.util.TimeZone;

@SpringBootApplication
public class ReportaYaApplication {

    public static void main(String[] args) {
        // Todas las fechas se manejan con la hora de México
        TimeZone.setDefault(TimeZone.getTimeZone("America/Mexico_City"));
        SpringApplication.run(ReportaYaApplication.class, args);
    }
}
