package mx.edu.utez.reportaya.config;

import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import mx.edu.utez.reportaya.dto.ErrorResponse;
import mx.edu.utez.reportaya.security.JwtAuthFilter;
import mx.edu.utez.reportaya.security.JwtService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.io.IOException;
import java.time.LocalDateTime;
import java.util.Arrays;
import java.util.List;

@Configuration
@EnableWebSecurity
public class SecurityConfig {

    @Value("${app.cors.origins}")
    private String corsOrigins;

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http, JwtService jwtService,
                                                   UserDetailsService userDetailsService,
                                                   ObjectMapper objectMapper) throws Exception {
        JwtAuthFilter jwtFilter = new JwtAuthFilter(jwtService, userDetailsService);

        http
                .csrf(AbstractHttpConfigurer::disable)
                .cors(Customizer.withDefaults())
                .httpBasic(AbstractHttpConfigurer::disable)
                .formLogin(AbstractHttpConfigurer::disable)
                .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers(HttpMethod.OPTIONS, "/**").permitAll()
                        .requestMatchers("/api/auth/**", "/error").permitAll()
                        // Transparencia: datos agregados y límites de los municipios, sin iniciar sesión
                        .requestMatchers(HttpMethod.GET, "/api/publico/**", "/api/municipios/limites").permitAll()
                        // Panel del SuperAdmin (catálogos)
                        .requestMatchers("/api/admin/**").hasRole("SUPERADMIN")
                        // Panel del municipio (el SuperAdmin también entra, a todos los municipios)
                        .requestMatchers("/api/municipio/**").hasAnyRole("MUNICIPIO", "SUPERADMIN")
                        // Acciones exclusivas del ciudadano
                        .requestMatchers(HttpMethod.POST, "/api/reportes").hasRole("CIUDADANO")
                        .requestMatchers("/api/reportes/mios").hasRole("CIUDADANO")
                        .requestMatchers("/api/reportes/*/votos").hasRole("CIUDADANO")
                        .requestMatchers(HttpMethod.POST, "/api/reportes/*/fotos").hasRole("CIUDADANO")
                        .requestMatchers(HttpMethod.POST, "/api/reportes/*/calificacion").hasRole("CIUDADANO")
                        // Consulta de reportes: cualquier usuario autenticado
                        .requestMatchers("/api/**").authenticated()
                        .anyRequest().permitAll())
                .exceptionHandling(ex -> ex
                        // Sin token o token inválido
                        .authenticationEntryPoint((req, res, e) ->
                                escribirError(objectMapper, req, res, HttpStatus.UNAUTHORIZED,
                                        "Debes iniciar sesión para acceder a este recurso"))
                        // Token válido pero sin el rol necesario
                        .accessDeniedHandler((req, res, e) ->
                                escribirError(objectMapper, req, res, HttpStatus.FORBIDDEN,
                                        "No tienes permiso para realizar esta acción")))
                .addFilterBefore(jwtFilter, UsernamePasswordAuthenticationFilter.class);

        return http.build();
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration config = new CorsConfiguration();
        List<String> origins = Arrays.stream(corsOrigins.split(","))
                .map(String::trim)
                .filter(s -> !s.isEmpty())
                .toList();
        config.setAllowedOrigins(origins);
        config.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
        config.setAllowedHeaders(List.of("Authorization", "Content-Type"));
        config.setMaxAge(3600L);

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", config);
        return source;
    }

    private void escribirError(ObjectMapper mapper, HttpServletRequest req, HttpServletResponse res,
                               HttpStatus status, String mensaje) throws IOException {
        res.setStatus(status.value());
        res.setContentType(MediaType.APPLICATION_JSON_VALUE);
        res.setCharacterEncoding("UTF-8");
        ErrorResponse body = new ErrorResponse(LocalDateTime.now(), status.value(), status.getReasonPhrase(),
                mensaje, req.getRequestURI(), null);
        mapper.writeValue(res.getOutputStream(), body);
    }
}
