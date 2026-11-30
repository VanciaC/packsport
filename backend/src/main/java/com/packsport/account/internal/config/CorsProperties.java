package com.packsport.account.internal.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

import java.util.List;

/**
 * Settings under {@code packsport.cors} in application.yml.
 *
 * @param allowedOrigins web origins allowed to call the API from a browser, e.g. the player
 *                       app on {@code http://localhost:8081}. Native apps are not concerned:
 *                       CORS is a browser rule.
 */
@ConfigurationProperties("packsport.cors")
public record CorsProperties(List<String> allowedOrigins) {

    public CorsProperties {
        allowedOrigins = allowedOrigins == null ? List.of() : List.copyOf(allowedOrigins);
    }
}
