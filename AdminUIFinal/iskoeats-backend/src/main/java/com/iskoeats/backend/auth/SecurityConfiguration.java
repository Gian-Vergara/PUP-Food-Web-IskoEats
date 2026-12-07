package com.iskoeats.backend.auth;

import com.iskoeats.backend.account.AccountResponse;
import com.iskoeats.backend.account.AccountService;
import com.iskoeats.backend.account.UserAccountRepository;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.Arrays;
import java.util.Map;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.security.web.csrf.CookieCsrfTokenRepository;
import org.springframework.security.web.csrf.CsrfTokenRequestAttributeHandler;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;
import tools.jackson.databind.ObjectMapper;

// Defines password hashing, session security, CSRF checks, role rules, and frontend CORS access.
@Configuration
@EnableWebSecurity
public class SecurityConfiguration {
    // Use BCrypt to store account passwords as one-way hashes.
    @Bean
    PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    // Configure session login/logout, CSRF protection, and role-restricted API routes.
    @Bean
    SecurityFilterChain securityFilterChain(
            HttpSecurity http,
            ObjectMapper objectMapper,
            AccountService accountService,
            UserAccountRepository accounts)
            throws Exception {
        CookieCsrfTokenRepository csrfRepository = CookieCsrfTokenRepository.withHttpOnlyFalse();

        http.cors(cors -> {})
                .addFilterBefore(
                        new AccountSessionValidationFilter(accounts),
                        UsernamePasswordAuthenticationFilter.class)
                .csrf(
                        csrf ->
                                csrf.csrfTokenRepository(csrfRepository)
                                        .csrfTokenRequestHandler(
                                                new CsrfTokenRequestAttributeHandler()))
                .authorizeHttpRequests(
                        requests ->
                                requests.requestMatchers(
                                                HttpMethod.GET, "/api/auth/csrf")
                                        .permitAll()
                                        .requestMatchers("/api/auth/login")
                                        .permitAll()
                                        .requestMatchers("/api/admin/**")
                                        .hasRole("ADMIN")
                                        .requestMatchers("/api/vendor/**")
                                        .hasRole("VENDOR")
                                        .requestMatchers("/api/auth/me")
                                        .authenticated()
                                        .anyRequest()
                                        .permitAll())
                .formLogin(
                        form ->
                                form.loginProcessingUrl("/api/auth/login")
                                        .usernameParameter("email")
                                        .passwordParameter("password")
                                        .successHandler(
                                                (request, response, authentication) -> {
                                                    AccountResponse account =
                                                            AccountResponse.from(
                                                                    accountService.findByEmail(
                                                                            authentication
                                                                                    .getName()));
                                                    writeJson(
                                                            response,
                                                            HttpServletResponse.SC_OK,
                                                            account,
                                                            objectMapper);
                                                })
                                        .failureHandler(
                                                (request, response, exception) ->
                                                        writeJson(
                                                                response,
                                                                HttpServletResponse.SC_UNAUTHORIZED,
                                                                Map.of(
                                                                        "message",
                                                                        "Email or password is incorrect, or the account is unavailable."),
                                                                objectMapper)))
                .logout(
                        logout ->
                                logout.logoutUrl("/api/auth/logout")
                                        .logoutSuccessHandler(
                                                (request, response, authentication) ->
                                                        response.setStatus(
                                                                HttpServletResponse.SC_NO_CONTENT)))
                .exceptionHandling(
                        exceptions ->
                                exceptions.authenticationEntryPoint(
                                        (request, response, exception) ->
                                                writeJson(
                                                        response,
                                                        HttpServletResponse.SC_UNAUTHORIZED,
                                                        Map.of("message", "Please log in."),
                                                        objectMapper)));

        return http.build();
    }

    // Allow credentialed browser requests only from the configured frontend origins.
    @Bean
    CorsConfigurationSource corsConfigurationSource(
            @Value("${iskoeats.frontend.allowed-origins}") String allowedOrigins) {
        CorsConfiguration configuration = new CorsConfiguration();
        configuration.setAllowedOrigins(
                Arrays.stream(allowedOrigins.split(",")).map(String::trim).toList());
        configuration.setAllowedMethods(
                Arrays.asList("GET", "POST", "PUT", "DELETE", "OPTIONS"));
        configuration.setAllowedHeaders(Arrays.asList("Content-Type", "X-XSRF-TOKEN"));
        configuration.setAllowCredentials(true);

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/api/**", configuration);
        return source;
    }

    // Write a JSON response for authentication success and failure handlers.
    private static void writeJson(
            HttpServletResponse response, int status, Object body, ObjectMapper objectMapper)
            throws IOException {
        response.setStatus(status);
        response.setContentType(MediaType.APPLICATION_JSON_VALUE);
        objectMapper.writeValue(response.getOutputStream(), body);
    }
}
