package com.packsport.rating.internal.web;

import com.jayway.jsonpath.JsonPath;
import com.packsport.TestFriends;
import com.packsport.TestPlayers;
import com.packsport.TestcontainersConfiguration;
import com.packsport.account.internal.service.TokenService;
import com.packsport.player.PlayerDirectory;
import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.assertj.MockMvcTester;
import org.springframework.test.web.servlet.assertj.MvcTestResult;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * End-to-end test of US-20: full context, real Postgres. Each test creates a 5-a-side
 * football match with a score, then rates through the API. Each test is rolled back.
 */
@SpringBootTest
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
@Transactional
class RatingApiIntegrationTest {

    /** Every active football category, fair play included. */
    private static final String FULL_RATING = """
            {"scores": {"SPEED": 7.5, "TECHNIQUE": 8, "PASSING": 6, "SHOOTING": 5,
                        "DEFENDING": 9, "TEAMWORK": 8, "FAIR_PLAY": 10}}
            """;

    @Autowired
    private MockMvcTester mvc;

    @Autowired
    private PlayerDirectory directory;

    @Autowired
    private TokenService tokens;

    @Autowired
    private EntityManager entityManager;

    @Autowired
    private JdbcTemplate jdbc;

    private TestPlayers testPlayers;
    private TestFriends testFriends;
    private List<String> sideA;
    private List<String> sideB;

    @BeforeEach
    void createPlayers() {
        testPlayers = new TestPlayers(directory, tokens);
        testFriends = new TestFriends(jdbc);
        sideA = testPlayers.create(5);
        sideB = testPlayers.create(5);
    }

    @Test
    void ratesATeammate() {
        String matchId = createMatchWithScore();

        MvcTestResult result = rate(matchId, sideA.get(0), sideA.get(1), FULL_RATING);

        assertThat(result).hasStatusOk();
        assertThat(result).bodyJson().extractingPath("$.raterId").isEqualTo(sideA.get(0));
        assertThat(result).bodyJson().extractingPath("$.ratedPlayerId").isEqualTo(sideA.get(1));
        assertThat(result).bodyJson().extractingPath("$.scores.SPEED").isEqualTo(7.5);
        assertThat(result).bodyJson().extractingPath("$.scores.FAIR_PLAY").isEqualTo(10.0);
    }

    @Test
    void opponentsCanBeRatedToo() {
        String matchId = createMatchWithScore();

        // RG-02: teammates are preselected in the app, but opponents can be added.
        assertThat(rate(matchId, sideA.get(0), sideB.get(0), FULL_RATING)).hasStatusOk();
    }

    @Test
    void sendingAgainReplacesTheRating() {
        String matchId = createMatchWithScore();
        rate(matchId, sideA.get(0), sideA.get(1), FULL_RATING);

        MvcTestResult changed = rate(matchId, sideA.get(0), sideA.get(1), """
                {"scores": {"SPEED": 3, "TECHNIQUE": 8, "PASSING": 6, "SHOOTING": 5,
                            "DEFENDING": 9, "TEAMWORK": 8, "FAIR_PLAY": 10}}
                """);

        assertThat(changed).hasStatusOk();
        assertThat(changed).bodyJson().extractingPath("$.scores.SPEED").isEqualTo(3.0);
        MvcTestResult mine = mine(matchId, sideA.get(0));
        assertThat(mine).bodyJson().extractingPath("$.ratings").asArray().hasSize(1);
        assertThat(mine).bodyJson().extractingPath("$.ratings[0].scores.SPEED").isEqualTo(3.0);
    }

    @Test
    void listsTheRatingsThePlayerGaveAndWhenRatingCloses() {
        String matchId = createMatchWithScore();
        rate(matchId, sideA.get(0), sideA.get(1), FULL_RATING);
        rate(matchId, sideA.get(0), sideA.get(2), FULL_RATING);
        // Somebody else's rating is not listed.
        rate(matchId, sideA.get(3), sideA.get(1), FULL_RATING);

        MvcTestResult mine = mine(matchId, sideA.get(0));

        assertThat(mine).hasStatusOk();
        assertThat(mine).bodyJson().extractingPath("$.open").isEqualTo(true);
        assertThat(mine).bodyJson().extractingPath("$.closesAt").isNotNull();
        assertThat(mine).bodyJson().extractingPath("$.ratings[*].ratedPlayerId").asArray()
                .containsExactly(sideA.get(1), sideA.get(2));
    }

    @Test
    void ratingIsNotOpenBeforeTheScore() {
        String matchId = createMatch();

        assertThat(rate(matchId, sideA.get(0), sideA.get(1), FULL_RATING)).hasStatus(HttpStatus.CONFLICT);
        MvcTestResult mine = mine(matchId, sideA.get(0));
        assertThat(mine).bodyJson().extractingPath("$.open").isEqualTo(false);
        assertThat(mine).bodyJson().extractingPath("$.closesAt").isNull();
    }

    @Test
    void ratingClosesSeventyTwoHoursAfterTheValidation() {
        String matchId = createMatchWithScore();
        rate(matchId, sideA.get(0), sideA.get(1), FULL_RATING);
        moveScoreEnteredAt(matchId, "73 hours");

        // Neither a new rating nor a change.
        assertThat(rate(matchId, sideA.get(0), sideA.get(2), FULL_RATING)).hasStatus(HttpStatus.CONFLICT);
        assertThat(rate(matchId, sideA.get(0), sideA.get(1), FULL_RATING)).hasStatus(HttpStatus.CONFLICT);
        assertThat(mine(matchId, sideA.get(0))).bodyJson().extractingPath("$.open").isEqualTo(false);
    }

    @Test
    void ratingOpensOnceTheCreatorValidatesTheMatch() {
        String matchId = createMatch();
        assertThat(mvc.put().uri("/api/matches/" + matchId + "/score")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(sideA.get(0)))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"periods\": [{\"sideA\": 4, \"sideB\": 2}]}")
                .exchange()).hasStatusOk();

        // #269: a score alone is not enough, the match must be confirmed.
        assertThat(rate(matchId, sideA.get(0), sideA.get(1), FULL_RATING)).hasStatus(HttpStatus.CONFLICT)
                .bodyJson().extractingPath("$.detail").isEqualTo("Rating opens once the match is validated with its score");

        assertThat(mvc.post().uri("/api/matches/" + matchId + "/validation")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(sideA.get(0))).exchange()).hasStatusOk();
        assertThat(rate(matchId, sideA.get(0), sideA.get(1), FULL_RATING)).hasStatusOk();
    }

    @Test
    void ratingIsStillOpenJustBeforeTheEndOfTheWindow() {
        String matchId = createMatchWithScore();
        moveScoreEnteredAt(matchId, "71 hours");

        assertThat(rate(matchId, sideA.get(0), sideA.get(1), FULL_RATING)).hasStatusOk();
    }

    @Test
    void playersCannotRateThemselves() {
        String matchId = createMatchWithScore();

        // RG-03: self-assessment is a separate feature (US-04).
        assertThat(rate(matchId, sideA.get(0), sideA.get(0), FULL_RATING)).hasStatus(HttpStatus.BAD_REQUEST);
    }

    @Test
    void ratingsGoByHalfPoints() {
        String matchId = createMatchWithScore();

        // RG-06 (spec v0.3): 7.5 is a slider position, 7.3 is not.
        assertThat(rate(matchId, sideA.get(0), sideA.get(1), FULL_RATING.replace("7.5", "7.3")))
                .hasStatus(HttpStatus.BAD_REQUEST);
        assertThat(rate(matchId, sideA.get(0), sideA.get(1), FULL_RATING)).hasStatusOk();
    }

    @Test
    void onlyPlayersWhoAttendedCanRate() {
        String matchId = createMatchWithScore();
        String outsider = testPlayers.create("Outsider");

        // RG-01, both ways.
        assertThat(rate(matchId, outsider, sideA.get(0), FULL_RATING)).hasStatus(HttpStatus.BAD_REQUEST);
        assertThat(rate(matchId, sideA.get(0), outsider, FULL_RATING)).hasStatus(HttpStatus.BAD_REQUEST);
    }

    @Test
    void guestsCanBeRatedButCannotRate() throws Exception {
        String matchId = createMatchWithGuestAndScore();
        String guest = guestId(matchId);

        assertThat(rate(matchId, sideA.get(0), guest, FULL_RATING)).hasStatusOk();
        // A guest has no account; a token is forged here to show the rule holds anyway.
        assertThat(rate(matchId, guest, sideA.get(0), FULL_RATING)).hasStatus(HttpStatus.BAD_REQUEST);
    }

    @Test
    void everyCategoryOfTheSportIsRequired() {
        String matchId = createMatchWithScore();

        MvcTestResult missingFairPlay = rate(matchId, sideA.get(0), sideA.get(1), """
                {"scores": {"SPEED": 7, "TECHNIQUE": 8, "PASSING": 6, "SHOOTING": 5,
                            "DEFENDING": 9, "TEAMWORK": 8}}
                """);

        assertThat(missingFairPlay).hasStatus(HttpStatus.BAD_REQUEST);
        assertThat(missingFairPlay).bodyJson().extractingPath("$.detail").asString().contains("FAIR_PLAY");
    }

    @Test
    void unknownCategoriesAreRejected() {
        String matchId = createMatchWithScore();

        MvcTestResult result = rate(matchId, sideA.get(0), sideA.get(1), """
                {"scores": {"SPEED": 7, "TECHNIQUE": 8, "PASSING": 6, "SHOOTING": 5,
                            "DEFENDING": 9, "TEAMWORK": 8, "FAIR_PLAY": 10, "SERVE": 4}}
                """);

        assertThat(result).hasStatus(HttpStatus.BAD_REQUEST);
        assertThat(result).bodyJson().extractingPath("$.detail").asString().contains("SERVE");
    }

    @Test
    void valuesGoFromOneToTen() {
        String matchId = createMatchWithScore();

        assertThat(rate(matchId, sideA.get(0), sideA.get(1), FULL_RATING.replace("\"SPEED\": 7", "\"SPEED\": 0")))
                .hasStatus(HttpStatus.BAD_REQUEST);
        assertThat(rate(matchId, sideA.get(0), sideA.get(1), FULL_RATING.replace("\"SPEED\": 7", "\"SPEED\": 11")))
                .hasStatus(HttpStatus.BAD_REQUEST);
    }

    @Test
    void aPlayerCanSkipATeammateTheyDidNotSeeEnough() {
        String matchId = createMatchWithScore();

        assertThat(skip(matchId, sideA.get(0), sideA.get(1))).hasStatus(HttpStatus.NO_CONTENT);
        // US-21: no rating from them.
        assertThat(mine(matchId, sideA.get(0))).bodyJson().extractingPath("$.ratings").asArray().isEmpty();
    }

    @Test
    void skippingTwiceChangesNothing() {
        String matchId = createMatchWithScore();
        skip(matchId, sideA.get(0), sideA.get(1));

        assertThat(skip(matchId, sideA.get(0), sideA.get(1))).hasStatus(HttpStatus.NO_CONTENT);
    }

    @Test
    void skippingWithdrawsTheRatingAlreadySent() {
        String matchId = createMatchWithScore();
        rate(matchId, sideA.get(0), sideA.get(1), FULL_RATING);
        rate(matchId, sideA.get(0), sideA.get(2), FULL_RATING);

        skip(matchId, sideA.get(0), sideA.get(1));

        assertThat(mine(matchId, sideA.get(0))).bodyJson().extractingPath("$.ratings[*].ratedPlayerId")
                .asArray().containsExactly(sideA.get(2));
    }

    @Test
    void ratingASkippedPlayerTakesTheSkipBack() {
        String matchId = createMatchWithScore();
        skip(matchId, sideA.get(0), sideA.get(1));

        assertThat(rate(matchId, sideA.get(0), sideA.get(1), FULL_RATING)).hasStatusOk();
        assertThat(mine(matchId, sideA.get(0))).bodyJson().extractingPath("$.ratings[*].ratedPlayerId")
                .asArray().containsExactly(sideA.get(1));
    }

    @Test
    void skippingFollowsTheRulesOfRating() {
        String matchId = createMatchWithScore();
        String outsider = testPlayers.create("Outsider");

        assertThat(skip(matchId, sideA.get(0), sideA.get(0))).hasStatus(HttpStatus.BAD_REQUEST);
        assertThat(skip(matchId, sideA.get(0), outsider)).hasStatus(HttpStatus.BAD_REQUEST);
        assertThat(skip(matchId, outsider, sideA.get(0))).hasStatus(HttpStatus.BAD_REQUEST);
        assertThat(skip(UUID.randomUUID().toString(), sideA.get(0), sideA.get(1))).hasStatus(HttpStatus.NOT_FOUND);
    }

    @Test
    void skippingClosesWithRating() {
        String matchId = createMatchWithScore();
        moveScoreEnteredAt(matchId, "73 hours");

        assertThat(skip(matchId, sideA.get(0), sideA.get(1))).hasStatus(HttpStatus.CONFLICT);
    }

    @Test
    void unknownMatchIsNotFound() {
        String unknown = UUID.randomUUID().toString();

        assertThat(rate(unknown, sideA.get(0), sideA.get(1), FULL_RATING)).hasStatus(HttpStatus.NOT_FOUND);
        assertThat(mine(unknown, sideA.get(0))).hasStatus(HttpStatus.NOT_FOUND);
    }

    @Test
    void ratingNeedsALoggedInPlayer() {
        String matchId = createMatchWithScore();

        MvcTestResult result = mvc.put().uri("/api/matches/" + matchId + "/ratings/" + sideA.get(1))
                .contentType(MediaType.APPLICATION_JSON)
                .content(FULL_RATING)
                .exchange();

        assertThat(result).hasStatus(HttpStatus.UNAUTHORIZED);
    }

    /** Pretends the score was entered this long ago, e.g. {@code "73 hours"}. */
    private void moveScoreEnteredAt(String matchId, String ago) {
        // Write pending changes, update the row behind Hibernate's back, then forget the
        // cached entities so the next request reads the new value.
        entityManager.flush();
        jdbc.update("UPDATE match SET score_entered_at = now() - CAST(? AS INTERVAL), validated_at = now() - CAST(? AS INTERVAL) WHERE id = ?",
                ago, ago, UUID.fromString(matchId));
        entityManager.clear();
    }

    private String createMatchWithScore() {
        String matchId = createMatch();
        putScore(matchId);
        return matchId;
    }

    private String createMatch() {
        return create("""
                {
                  "sportCode": "FOOTBALL",
                  "playedAt": "2026-11-26T19:00:00Z",
                  "sideA": {"playerIds": %s},
                  "sideB": {"playerIds": %s}
                }
                """.formatted(json(sideA), json(sideB)));
    }

    /** Side B: four players of {@link #sideB} and one guest. */
    private String createMatchWithGuestAndScore() {
        String matchId = create("""
                {
                  "sportCode": "FOOTBALL",
                  "playedAt": "2026-11-26T19:00:00Z",
                  "sideA": {"playerIds": %s},
                  "sideB": {"playerIds": %s, "guestNames": ["Karim"]}
                }
                """.formatted(json(sideA), json(sideB.subList(0, 4))));
        putScore(matchId);
        return matchId;
    }

    private String guestId(String matchId) throws Exception {
        MvcTestResult match = mvc.get().uri("/api/matches/" + matchId)
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(sideA.get(0)))
                .exchange();
        List<String> sideBIds = JsonPath.read(match.getResponse().getContentAsString(), "$.sideB.playerIds");
        return sideBIds.stream().filter(id -> !sideB.contains(id)).findFirst().orElseThrow();
    }

    /** Created by the first player of side A, who then manages both sides. */
    private String create(String body) {
        testFriends.befriend(sideA.get(0), sideA, sideB);
        MvcTestResult created = mvc.post().uri("/api/matches")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(sideA.get(0)))
                .contentType(MediaType.APPLICATION_JSON)
                .content(body)
                .exchange();
        assertThat(created).hasStatus(HttpStatus.CREATED);
        try {
            return JsonPath.read(created.getResponse().getContentAsString(), "$.id");
        } catch (Exception e) {
            throw new IllegalStateException(e);
        }
    }

    private void putScore(String matchId) {
        MvcTestResult result = mvc.put().uri("/api/matches/" + matchId + "/score")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(sideA.get(0)))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"periods\": [{\"sideA\": 4, \"sideB\": 2}]}")
                .exchange();
        assertThat(result).hasStatusOk();
        // #269: rating opens once the creator validates the match.
        assertThat(mvc.post().uri("/api/matches/" + matchId + "/validation")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(sideA.get(0))).exchange()).hasStatusOk();
    }

    private MvcTestResult rate(String matchId, String raterId, String ratedId, String body) {
        return mvc.put().uri("/api/matches/" + matchId + "/ratings/" + ratedId)
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(raterId))
                .contentType(MediaType.APPLICATION_JSON)
                .content(body)
                .exchange();
    }

    private MvcTestResult skip(String matchId, String raterId, String skippedId) {
        return mvc.put().uri("/api/matches/" + matchId + "/ratings/" + skippedId + "/skip")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(raterId))
                .exchange();
    }

    private MvcTestResult mine(String matchId, String raterId) {
        return mvc.get().uri("/api/matches/" + matchId + "/ratings/mine")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(raterId))
                .exchange();
    }

    private static String json(List<String> ids) {
        return ids.stream().map(id -> "\"" + id + "\"").collect(Collectors.joining(", ", "[", "]"));
    }
}
