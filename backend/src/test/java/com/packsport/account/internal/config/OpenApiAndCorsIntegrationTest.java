package com.packsport.account.internal.config;

import com.packsport.TestcontainersConfiguration;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.test.web.servlet.assertj.MockMvcTester;
import org.springframework.test.web.servlet.assertj.MvcTestResult;

import static org.assertj.core.api.Assertions.assertThat;

/** #14: the API describes itself, and the web player app may call it from its own origin. */
@SpringBootTest
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
class OpenApiAndCorsIntegrationTest {

    /** The default allowed origin: packsport.app-base-url, where Expo serves the web app. */
    private static final String APP_ORIGIN = "http://localhost:8081";

    @Autowired
    private MockMvcTester mvc;

    @Test
    void describesTheApiWithoutAToken() {
        MvcTestResult docs = mvc.get().uri("/v3/api-docs").exchange();

        assertThat(docs).hasStatusOk();
        assertThat(docs).bodyJson().extractingPath("$.info.title").isEqualTo("PackSport API");
        assertThat(docs).bodyJson().extractingPath("$.paths").asMap()
                .containsKeys("/api/auth/login", "/api/matches", "/api/matches/{matchId}/ratings/{playerId}",
                        "/api/players/{playerId}/card", "/api/me/self-assessments");
        assertThat(docs).bodyJson().extractingPath("$.components.securitySchemes.bearer.scheme").isEqualTo("bearer");
        assertThat(docs).bodyJson().extractingPath("$.components.securitySchemes.bearer.bearerFormat").isEqualTo("JWT");
    }

    @Test
    void theLoggedInPlayerIsNotARequestParameter() {
        MvcTestResult docs = mvc.get().uri("/v3/api-docs").exchange();

        // @CurrentPlayer comes from the token: only sportCode is asked for.
        assertThat(docs).bodyJson().extractingPath("$.paths['/api/me/self-assessments'].get.parameters[*].name")
                .asArray().containsExactly("sportCode");
        assertThat(docs).bodyJson().doesNotHavePath("$.paths['/api/matches'].post.parameters");
    }

    @Test
    void responsesAreJson() {
        MvcTestResult docs = mvc.get().uri("/v3/api-docs").exchange();

        // Not "*/*": the generated TypeScript client reads the JSON schema of each response.
        assertThat(docs).bodyJson()
                .extractingPath("$.paths['/api/players/{playerId}/card'].get.responses['200'].content")
                .asMap().containsOnlyKeys("application/json");
    }

    @Test
    void eachResponseRecordHasItsOwnSchema() {
        MvcTestResult docs = mvc.get().uri("/v3/api-docs").exchange();

        // Two nested records with the same simple name would share one schema, and the
        // generated client would type the comparison's lines as the card's.
        assertThat(docs).bodyJson()
                .extractingPath("$.components.schemas.ViewComparisonResponse.properties.categories.items.$ref")
                .isEqualTo("#/components/schemas/ComparisonCategoryResponse");
        assertThat(docs).bodyJson().extractingPath("$.components.schemas.ComparisonCategoryResponse.properties")
                .asMap().containsKeys("othersValue", "selfValue", "gapRating");
    }

    @Test
    void servesSwaggerUi() {
        MvcTestResult ui = mvc.get().uri("/swagger-ui/index.html").exchange();

        assertThat(ui).hasStatusOk();
    }

    @Test
    void letsTheWebAppCallTheApi() {
        // The browser's preflight before a cross-origin POST with a JSON body.
        MvcTestResult preflight = mvc.options().uri("/api/auth/login")
                .header(HttpHeaders.ORIGIN, APP_ORIGIN)
                .header(HttpHeaders.ACCESS_CONTROL_REQUEST_METHOD, "POST")
                .header(HttpHeaders.ACCESS_CONTROL_REQUEST_HEADERS, "content-type")
                .exchange();

        assertThat(preflight).hasStatusOk();
        assertThat(preflight).headers().hasValue(HttpHeaders.ACCESS_CONTROL_ALLOW_ORIGIN, APP_ORIGIN);
    }

    @Test
    void letsTheWebAppSendItsToken() {
        MvcTestResult preflight = mvc.options().uri("/api/players/x/card")
                .header(HttpHeaders.ORIGIN, APP_ORIGIN)
                .header(HttpHeaders.ACCESS_CONTROL_REQUEST_METHOD, "GET")
                .header(HttpHeaders.ACCESS_CONTROL_REQUEST_HEADERS, "authorization")
                .exchange();

        // No token on a preflight: the browser never sends one there.
        assertThat(preflight).hasStatusOk();
        assertThat(preflight).headers().hasValue(HttpHeaders.ACCESS_CONTROL_ALLOW_ORIGIN, APP_ORIGIN);
    }

    @Test
    void refusesOtherOrigins() {
        MvcTestResult preflight = mvc.options().uri("/api/auth/login")
                .header(HttpHeaders.ORIGIN, "https://evil.example")
                .header(HttpHeaders.ACCESS_CONTROL_REQUEST_METHOD, "POST")
                .exchange();

        assertThat(preflight).hasStatus(HttpStatus.FORBIDDEN);
        assertThat(preflight).headers().doesNotContainHeader(HttpHeaders.ACCESS_CONTROL_ALLOW_ORIGIN);
    }
}
