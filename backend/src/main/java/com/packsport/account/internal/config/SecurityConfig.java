package com.packsport.account.internal.config;

import com.nimbusds.jose.jwk.source.ImmutableSecret;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.security.oauth2.jwt.NimbusJwtEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import javax.crypto.SecretKey;
import javax.crypto.spec.SecretKeySpec;
import java.security.SecureRandom;
import java.time.Duration;
import java.util.Base64;
import java.util.List;

/**
 * Stateless JWT authentication (#15). No server session and no cookie: each request
 * carries {@code Authorization: Bearer <access token>}, which Spring Security checks
 * before the controller runs. Only sign-up, login, refresh, logout and the email links
 * (confirmation, password reset) are public.
 */
@Configuration
@EnableConfigurationProperties({AuthProperties.class, CorsProperties.class})
class SecurityConfig {

    private static final Logger log = LoggerFactory.getLogger(SecurityConfig.class);
    private static final int MIN_SECRET_BYTES = 32;

    @Bean
    SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        http
                // CSRF attacks ride on cookies sent by the browser; a bearer token is never sent automatically.
                .csrf(csrf -> csrf.disable())
                // Lets the web player app, served from another origin, call the API (corsConfigurationSource).
                .cors(Customizer.withDefaults())
                .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .authorizeHttpRequests(requests -> requests
                        .requestMatchers(HttpMethod.POST,
                                "/api/auth/register", "/api/auth/login", "/api/auth/refresh", "/api/auth/logout",
                                "/api/auth/confirm-email", "/api/auth/password-reset", "/api/auth/password-reset/confirm")
                        .permitAll()
                        .requestMatchers("/actuator/health", "/actuator/health/**", "/error").permitAll()
                        // Stored images (#92): read by <img> tags, which send no token; the ids are random.
                        .requestMatchers(HttpMethod.GET, "/api/images/*").permitAll()
                        // A player's profile shared by a link (US-61): read only, for visitors too.
                        .requestMatchers(HttpMethod.GET, "/api/public/**").permitAll()
                        // The API description and its UI (#14): they show routes, never data.
                        .requestMatchers("/v3/api-docs", "/v3/api-docs/**", "/swagger-ui.html", "/swagger-ui/**")
                        .permitAll()
                        .anyRequest().authenticated())
                .oauth2ResourceServer(server -> server.jwt(Customizer.withDefaults()));
        return http.build();
    }

    /**
     * Which browser origins may call the API. The browser asks first (an OPTIONS "preflight"
     * request) and only sends the real request if the answer allows it.
     */
    @Bean
    CorsConfigurationSource corsConfigurationSource(CorsProperties properties) {
        CorsConfiguration cors = new CorsConfiguration();
        cors.setAllowedOrigins(properties.allowedOrigins());
        cors.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
        cors.setAllowedHeaders(List.of("Authorization", "Content-Type"));
        // Headers the app reads: where a created resource lives, and when to retry after a 429.
        cors.setExposedHeaders(List.of("Location", "Retry-After"));
        // The token travels in a header, not in a cookie: no credentials needed.
        cors.setAllowCredentials(false);
        cors.setMaxAge(Duration.ofHours(1));
        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/api/**", cors);
        return source;
    }

    @Bean
    SecretKey jwtSigningKey(AuthProperties properties) {
        byte[] secret;
        if (properties.jwtSecret() == null || properties.jwtSecret().isBlank()) {
            log.warn("packsport.auth.jwt-secret is not set: using a random key, tokens won't survive a restart");
            secret = new byte[MIN_SECRET_BYTES];
            new SecureRandom().nextBytes(secret);
        } else {
            secret = Base64.getDecoder().decode(properties.jwtSecret());
            if (secret.length < MIN_SECRET_BYTES) {
                throw new IllegalStateException("packsport.auth.jwt-secret must be at least " + MIN_SECRET_BYTES + " bytes");
            }
        }
        return new SecretKeySpec(secret, "HmacSHA256");
    }

    /** Signs access tokens with HMAC-SHA256: the API both issues and checks them, so one shared key is enough. */
    @Bean
    JwtEncoder jwtEncoder(SecretKey jwtSigningKey) {
        return new NimbusJwtEncoder(new ImmutableSecret<>(jwtSigningKey));
    }

    /** Checks the signature and the expiry of every incoming token. */
    @Bean
    JwtDecoder jwtDecoder(SecretKey jwtSigningKey) {
        return NimbusJwtDecoder.withSecretKey(jwtSigningKey).macAlgorithm(MacAlgorithm.HS256).build();
    }

    @Bean
    PasswordEncoder passwordEncoder(AuthProperties properties) {
        return new BCryptPasswordEncoder(properties.bcryptStrength());
    }
}
