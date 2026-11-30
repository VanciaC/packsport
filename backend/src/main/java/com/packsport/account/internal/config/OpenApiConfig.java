package com.packsport.account.internal.config;

import com.packsport.account.CurrentPlayer;
import io.swagger.v3.oas.models.Components;
import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.security.SecurityRequirement;
import io.swagger.v3.oas.models.security.SecurityScheme;
import org.springdoc.core.utils.SpringDocUtils;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/**
 * The OpenAPI description of the API (#14), built by springdoc from the controllers:
 * JSON at {@code /v3/api-docs}, Swagger UI at {@code /swagger-ui.html}. The apps generate
 * their TypeScript client from it (spec §7.6).
 * <p>
 * Lives next to {@link SecurityConfig} because it describes how to authenticate.
 */
@Configuration
class OpenApiConfig {

    static final String BEARER = "bearer";

    static {
        // @CurrentPlayer comes from the token, not from the request: hide it from the description,
        // or every endpoint would show a "playerId" query parameter to fill in.
        SpringDocUtils.getConfig().addAnnotationsToIgnore(CurrentPlayer.class);
    }

    @Bean
    OpenAPI packsportOpenApi() {
        return new OpenAPI()
                .info(new Info()
                        .title("PackSport API")
                        .version("v1")
                        .description("Player API of PackSport. Log in with POST /api/auth/login, then send "
                                + "the access token as \"Authorization: Bearer <token>\". "
                                + "Only sign-up, login, refresh, logout and email links work without it."))
                .components(new Components().addSecuritySchemes(BEARER, new SecurityScheme()
                        .type(SecurityScheme.Type.HTTP)
                        .scheme("bearer")
                        .bearerFormat("JWT")))
                // Most endpoints need a token: required everywhere, the public ones still work without.
                .addSecurityItem(new SecurityRequirement().addList(BEARER));
    }
}
