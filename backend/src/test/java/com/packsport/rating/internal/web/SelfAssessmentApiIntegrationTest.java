package com.packsport.rating.internal.web;

import com.packsport.TestPlayers;
import com.packsport.TestcontainersConfiguration;
import com.packsport.account.internal.service.TokenService;
import com.packsport.player.PlayerDirectory;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.assertj.MockMvcTester;
import org.springframework.test.web.servlet.assertj.MvcTestResult;
import org.springframework.transaction.annotation.Transactional;

import static org.assertj.core.api.Assertions.assertThat;

/** End-to-end test of US-04: full context, real Postgres, each test rolled back. */
@SpringBootTest
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
@Transactional
class SelfAssessmentApiIntegrationTest {

    /** Every active football category, fair play included; %s is the SPEED value. */
    private static final String FOOTBALL = """
            {"sportCode": "FOOTBALL",
             "scores": {"SPEED": %s, "TECHNIQUE": 6, "PASSING": 7, "SHOOTING": 5,
                        "DEFENDING": 4, "TEAMWORK": 8, "FAIR_PLAY": 9}}
            """;

    @Autowired
    private MockMvcTester mvc;

    @Autowired
    private PlayerDirectory directory;

    @Autowired
    private TokenService tokens;

    private TestPlayers testPlayers;
    private String player;

    @BeforeEach
    void createPlayer() {
        testPlayers = new TestPlayers(directory, tokens);
        player = testPlayers.create("Zizou");
    }

    @Test
    void recordsASelfAssessment() {
        MvcTestResult result = assess(player, FOOTBALL.formatted(6));

        assertThat(result).hasStatus(HttpStatus.CREATED);
        assertThat(result).bodyJson().extractingPath("$.id").isNotNull();
        assertThat(result).bodyJson().extractingPath("$.sportCode").isEqualTo("FOOTBALL");
        assertThat(result).bodyJson().extractingPath("$.scores.SPEED").isEqualTo(6.0);
        assertThat(result).bodyJson().extractingPath("$.scores.FAIR_PLAY").isEqualTo(9.0);
        assertThat(result).bodyJson().extractingPath("$.comment").isNull();
        assertThat(result).bodyJson().extractingPath("$.createdAt").isNotNull();
    }

    @Test
    void theHistoryTellsTheStoryWithOptionalComments() {
        assess(player, FOOTBALL.formatted(5));
        assess(player, withComment(FOOTBALL.formatted(7), "Back to club football, much faster now"));

        MvcTestResult history = history(player);

        assertThat(history).bodyJson().extractingPath("$[0].scores.SPEED").isEqualTo(7.0);
        assertThat(history).bodyJson().extractingPath("$[0].comment").isEqualTo("Back to club football, much faster now");
        assertThat(history).bodyJson().extractingPath("$[1].comment").isNull();
    }

    @Test
    void aCommentHasAtMostTwoHundredCharacters() {
        MvcTestResult result = assess(player, withComment(FOOTBALL.formatted(6), "a".repeat(201)));

        assertThat(result).hasStatus(HttpStatus.BAD_REQUEST);
        assertThat(result).bodyJson().extractingPath("$.detail").asString().contains("200");
    }

    @Test
    void historyIsEmptyBeforeTheFirstOne() {
        // Right after sign-up: the app sends the player to the self-assessment screen.
        MvcTestResult history = history(player);

        assertThat(history).hasStatusOk();
        assertThat(history).bodyJson().extractingPath("$").asArray().isEmpty();
    }

    @Test
    void assessingAgainKeepsTheHistoryNewestFirst() {
        assess(player, FOOTBALL.formatted(5));
        assess(player, FOOTBALL.formatted(8));

        MvcTestResult history = history(player);

        assertThat(history).bodyJson().extractingPath("$").asArray().hasSize(2);
        // The first one is the current view, overlaid on the radar (RG-15).
        assertThat(history).bodyJson().extractingPath("$[0].scores.SPEED").isEqualTo(8.0);
        assertThat(history).bodyJson().extractingPath("$[1].scores.SPEED").isEqualTo(5.0);
    }

    @Test
    void eachPlayerOnlySeesTheirOwn() {
        String other = testPlayers.create("Other");
        assess(other, FOOTBALL.formatted(9));

        assertThat(history(player)).bodyJson().extractingPath("$").asArray().isEmpty();
    }

    @Test
    void everyCategoryOfTheSportIsRequired() {
        MvcTestResult result = assess(player, """
                {"sportCode": "FOOTBALL", "scores": {"SPEED": 6}}
                """);

        assertThat(result).hasStatus(HttpStatus.BAD_REQUEST);
        assertThat(result).bodyJson().extractingPath("$.detail").asString().contains("Missing categories");
    }

    @Test
    void valuesGoFromOneToTen() {
        assertThat(assess(player, FOOTBALL.formatted(0))).hasStatus(HttpStatus.BAD_REQUEST);
        assertThat(assess(player, FOOTBALL.formatted(11))).hasStatus(HttpStatus.BAD_REQUEST);
    }

    @Test
    void valuesGoByHalfPoints() {
        // RG-06 (spec v0.3): the same sliders as the rating form.
        assertThat(assess(player, FOOTBALL.formatted(7.3))).hasStatus(HttpStatus.BAD_REQUEST);
        MvcTestResult result = assess(player, FOOTBALL.formatted(7.5));
        assertThat(result).hasStatus(HttpStatus.CREATED);
        assertThat(result).bodyJson().extractingPath("$.scores.SPEED").isEqualTo(7.5);
    }

    @Test
    void unknownSportIsRejected() {
        assertThat(assess(player, FOOTBALL.formatted(6).replace("FOOTBALL", "CURLING")))
                .hasStatus(HttpStatus.BAD_REQUEST);
    }

    @Test
    void guestsCannotSelfAssess() {
        // A guest has no account; a token is forged here to show the rule holds anyway.
        String guest = directory.registerGuest("Karim").toString();

        assertThat(assess(guest, FOOTBALL.formatted(6))).hasStatus(HttpStatus.BAD_REQUEST);
    }

    @Test
    void needsALoggedInPlayer() {
        MvcTestResult result = mvc.post().uri("/api/me/self-assessments")
                .contentType(MediaType.APPLICATION_JSON)
                .content(FOOTBALL.formatted(6))
                .exchange();

        assertThat(result).hasStatus(HttpStatus.UNAUTHORIZED);
    }

    /** Adds a comment to a body built from {@link #FOOTBALL}. */
    private static String withComment(String body, String comment) {
        return body.strip().replaceFirst("}$", ", \"comment\": \"" + comment + "\"}");
    }

    private MvcTestResult assess(String playerId, String body) {
        return mvc.post().uri("/api/me/self-assessments")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(playerId))
                .contentType(MediaType.APPLICATION_JSON)
                .content(body)
                .exchange();
    }

    private MvcTestResult history(String playerId) {
        return mvc.get().uri("/api/me/self-assessments?sportCode=FOOTBALL")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(playerId))
                .exchange();
    }
}
