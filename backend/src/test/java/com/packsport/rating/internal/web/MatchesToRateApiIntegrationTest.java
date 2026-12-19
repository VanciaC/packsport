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
 * End-to-end test of GET /api/me/matches-to-rate (#128): the "Noter" entry of the app.
 * Full context, real Postgres, each test rolled back.
 */
@SpringBootTest
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
@Transactional
class MatchesToRateApiIntegrationTest {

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
    void listsTheTeammatesOfAMatchWithAScore() {
        String matchId = createMatchWithScore();

        MvcTestResult result = toRate(sideA.get(0));

        assertThat(result).hasStatusOk();
        assertThat(result).bodyJson().extractingPath("$").asArray().hasSize(1);
        assertThat(result).bodyJson().extractingPath("$[0].matchId").isEqualTo(matchId);
        assertThat(result).bodyJson().extractingPath("$[0].closesAt").isNotNull();
        assertThat(result).bodyJson().extractingPath("$[0].leftToRate").isEqualTo(4);
        // The four others of side A, not the player.
        assertThat(result).bodyJson().extractingPath("$[0].teammates[*].playerId").asArray()
                .containsExactlyInAnyOrderElementsOf(sideA.subList(1, 5));
        assertThat(result).bodyJson().extractingPath("$[0].teammates[0].given").isNull();
    }

    @Test
    void listsTheOpponentsApartAndTheyNeverCountAsLeftToRate() {
        String matchId = createMatchWithScore();

        MvcTestResult result = toRate(sideB.get(0));

        // US-22: the five players of side A, optional (RG-02).
        assertThat(result).bodyJson().extractingPath("$[0].opponents[*].playerId").asArray()
                .containsExactlyInAnyOrderElementsOf(sideA);
        assertThat(result).bodyJson().extractingPath("$[0].leftToRate").isEqualTo(4);

        rate(matchId, sideB.get(0), sideA.get(0));
        MvcTestResult after = toRate(sideB.get(0));
        assertThat(after).bodyJson().extractingPath("$[0].leftToRate").isEqualTo(4);
        assertThat(after).bodyJson()
                .extractingPath("$[0].opponents[?(@.playerId == '" + sideA.get(0) + "')].given.SPEED")
                .asArray().containsExactly(7.5);
    }

    @Test
    void theScoreStartsWithThePlayersSide() {
        createMatchWithScore(); // side A 4 - 2 side B

        assertThat(toRate(sideA.get(0))).bodyJson().extractingPath("$[0].score[0].mine").isEqualTo(4);
        assertThat(toRate(sideB.get(0))).bodyJson().extractingPath("$[0].score[0].mine").isEqualTo(2);
        assertThat(toRate(sideB.get(0))).bodyJson().extractingPath("$[0].score[0].other").isEqualTo(4);
    }

    @Test
    void aRatedTeammateComesWithTheValuesGiven() {
        String matchId = createMatchWithScore();
        rate(matchId, sideA.get(0), sideA.get(1));

        MvcTestResult result = toRate(sideA.get(0));

        assertThat(result).bodyJson().extractingPath("$[0].leftToRate").isEqualTo(3);
        assertThat(result).bodyJson()
                .extractingPath("$[0].teammates[?(@.playerId == '" + sideA.get(1) + "')].given.SPEED")
                .asArray().containsExactly(7.5);
    }

    @Test
    void aSkippedTeammateIsNoLongerLeftToRate() {
        String matchId = createMatchWithScore();
        mvc.put().uri("/api/matches/" + matchId + "/ratings/" + sideA.get(1) + "/skip")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(sideA.get(0)))
                .exchange();

        MvcTestResult result = toRate(sideA.get(0));

        assertThat(result).bodyJson().extractingPath("$[0].leftToRate").isEqualTo(3);
        assertThat(result).bodyJson()
                .extractingPath("$[0].teammates[?(@.playerId == '" + sideA.get(1) + "')].skipped")
                .asArray().containsExactly(true);
        assertThat(result).bodyJson()
                .extractingPath("$[0].teammates[?(@.playerId == '" + sideA.get(2) + "')].skipped")
                .asArray().containsExactly(false);
    }

    @Test
    void aMatchStaysListedOnceEveryTeammateIsRated() {
        String matchId = createMatchWithScore();
        sideA.subList(1, 5).forEach(teammate -> rate(matchId, sideA.get(0), teammate));

        // Ratings can still change until the window closes.
        MvcTestResult result = toRate(sideA.get(0));
        assertThat(result).bodyJson().extractingPath("$").asArray().hasSize(1);
        assertThat(result).bodyJson().extractingPath("$[0].leftToRate").isEqualTo(0);
    }

    @Test
    void countsTheOtherPlayersWhoHaveNotFinishedRatingYet() {
        String matchId = createMatchWithScore();
        // Rating every teammate is not enough: one's own side is still to rate (#244).
        sideA.subList(1, 5).forEach(teammate -> rate(matchId, sideA.get(0), teammate));

        MvcTestResult result = toRate(sideA.get(0));
        // The nine others, a number: never who.
        assertThat(result).bodyJson().extractingPath("$[0].stillRating").isEqualTo(9);
        assertThat(result).bodyJson().extractingPath("$[0].finished").isEqualTo(false);
    }

    @Test
    void eachPlayerComesWithTheirStatsInTheMatchOrNull() {
        String matchId = createMatchWithScore();
        MvcTestResult entered = mvc.put().uri("/api/matches/" + matchId + "/players/" + sideA.get(1) + "/stats")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(sideA.get(0)))
                .contentType(MediaType.APPLICATION_JSON).content("{\"stats\": {\"GOALS\": 2, \"ASSISTS\": 1}}")
                .exchange();
        assertThat(entered).hasStatusOk();

        MvcTestResult result = toRate(sideA.get(0));

        // #374: the express rating shows what the player did, or that nothing was entered.
        assertThat(result).bodyJson()
                .extractingPath("$[0].teammates[?(@.playerId == '" + sideA.get(1) + "')].stats.GOALS")
                .asArray().containsExactly(2);
        assertThat(result).bodyJson()
                .extractingPath("$[0].teammates[?(@.playerId == '" + sideA.get(2) + "')].stats")
                .asArray().containsExactly((Object) null);
    }

    @Test
    void eachPlayerComesWithTheCardValuesTheCardShows() {
        // An earlier match, closed, where three teammates rated the second player of side A.
        String earlier = createMatchWithScore();
        sideA.subList(2, 5).forEach(rater -> rate(earlier, rater, sideA.get(1)));
        moveScoreEnteredAt(earlier, "73 hours");
        createMatchWithScore();

        MvcTestResult result = toRate(sideA.get(0));

        // #374: "Comme d'hab" starts from the card: the median of 7.5, 7.5 and 7.5.
        assertThat(result).bodyJson()
                .extractingPath("$[0].teammates[?(@.playerId == '" + sideA.get(1) + "')].usual.SPEED")
                .asArray().containsExactly(7.5);
        // Never rated: the card shows nothing, so nothing to start from.
        assertThat(result).bodyJson()
                .extractingPath("$[0].teammates[?(@.playerId == '" + sideA.get(2) + "')].usual.SPEED")
                .asArray().isEmpty();
    }

    @Test
    void aMatchWithoutScoreIsNotListed() {
        createMatch();

        assertThat(toRate(sideA.get(0))).bodyJson().extractingPath("$").asArray().isEmpty();
    }

    @Test
    void aMatchLeavesTheListWhenRatingCloses() {
        String matchId = createMatchWithScore();
        moveScoreEnteredAt(matchId, "73 hours");

        assertThat(toRate(sideA.get(0))).bodyJson().extractingPath("$").asArray().isEmpty();
    }

    @Test
    void onlyTheMatchesThePlayerAttendedAreListed() {
        createMatchWithScore();
        String outsider = testPlayers.create("Outsider");

        assertThat(toRate(outsider)).bodyJson().extractingPath("$").asArray().isEmpty();
    }

    @Test
    void theListNeedsALoggedInPlayer() {
        assertThat(mvc.get().uri("/api/me/matches-to-rate").exchange()).hasStatus(HttpStatus.UNAUTHORIZED);
    }

    private MvcTestResult toRate(String playerId) {
        return mvc.get().uri("/api/me/matches-to-rate")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(playerId))
                .exchange();
    }

    private void rate(String matchId, String raterId, String ratedId) {
        MvcTestResult result = mvc.put().uri("/api/matches/" + matchId + "/ratings/" + ratedId)
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(raterId))
                .contentType(MediaType.APPLICATION_JSON)
                .content(FULL_RATING)
                .exchange();
        assertThat(result).hasStatusOk();
    }

    /** Pretends the score was entered this long ago, e.g. {@code "73 hours"}. */
    private void moveScoreEnteredAt(String matchId, String ago) {
        entityManager.flush();
        jdbc.update("UPDATE match SET score_entered_at = now() - CAST(? AS INTERVAL), validated_at = now() - CAST(? AS INTERVAL) WHERE id = ?",
                ago, ago, UUID.fromString(matchId));
        entityManager.clear();
    }

    private String createMatchWithScore() {
        String matchId = createMatch();
        MvcTestResult result = mvc.put().uri("/api/matches/" + matchId + "/score")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(sideA.get(0)))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"periods\": [{\"sideA\": 4, \"sideB\": 2}]}")
                .exchange();
        assertThat(result).hasStatusOk();
        // #269: rating opens once the creator validates the match.
        assertThat(mvc.post().uri("/api/matches/" + matchId + "/validation")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(sideA.get(0))).exchange()).hasStatusOk();
        return matchId;
    }

    /** Created by the first player of side A. */
    private String createMatch() {
        testFriends.befriend(sideA.get(0), sideA, sideB);
        MvcTestResult created = mvc.post().uri("/api/matches")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(sideA.get(0)))
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {
                          "sportCode": "FOOTBALL",
                          "playedAt": "2026-11-26T19:00:00Z",
                          "sideA": {"playerIds": %s},
                          "sideB": {"playerIds": %s}
                        }
                        """.formatted(json(sideA), json(sideB)))
                .exchange();
        assertThat(created).hasStatus(HttpStatus.CREATED);
        try {
            return JsonPath.read(created.getResponse().getContentAsString(), "$.id");
        } catch (Exception e) {
            throw new IllegalStateException(e);
        }
    }

    private static String json(List<String> ids) {
        return ids.stream().map(id -> "\"" + id + "\"").collect(Collectors.joining(", ", "[", "]"));
    }
}
