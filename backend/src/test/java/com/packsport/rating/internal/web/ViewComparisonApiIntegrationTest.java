package com.packsport.rating.internal.web;

import com.jayway.jsonpath.JsonPath;
import com.packsport.TestFriends;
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
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.assertj.MockMvcTester;
import org.springframework.test.web.servlet.assertj.MvcTestResult;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;
import java.util.stream.Collectors;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * End-to-end test of US-30: ratings and self-assessments go in through their APIs, the
 * comparison comes out. Each test is rolled back. Side A is {@code me} plus four teammates.
 */
@SpringBootTest
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
@Transactional
class ViewComparisonApiIntegrationTest {

    @Autowired
    private JdbcTemplate jdbc;

    @Autowired
    private MockMvcTester mvc;

    @Autowired
    private PlayerDirectory directory;

    @Autowired
    private TokenService tokens;

    private TestPlayers testPlayers;
    private TestFriends testFriends;
    private String me;
    private List<String> teammates;
    private List<String> opponents;

    @BeforeEach
    void createPlayers() {
        testPlayers = new TestPlayers(directory, tokens);
        testFriends = new TestFriends(jdbc);
        me = testPlayers.create("Karim");
        teammates = testPlayers.create(4);
        opponents = testPlayers.create(5);
    }

    @Test
    void comparesTheLatestSelfAssessmentWithTheCard() {
        // Others: SPEED median 7, other radar categories median 6.
        String match = createMatchWithScore();
        rate(match, teammates.get(0), scores(6, 6, 8));
        rate(match, teammates.get(1), scores(7, 6, 8));
        rate(match, teammates.get(2), scores(8, 6, 8));
        // Me: an older view, then the current one with SPEED 9 and the rest 5.
        selfAssess(scores(4, 4, 4), null);
        selfAssess(scores(9, 5, 10), "Back to club football");

        MvcTestResult comparison = compare(me);

        assertThat(comparison).hasStatusOk();
        assertThat(comparison).bodyJson().extractingPath("$.ratedBy").isEqualTo(3);
        assertThat(comparison).bodyJson().extractingPath("$.selfAssessedAt").isNotNull();
        assertThat(comparison).bodyJson().extractingPath("$.comment").isEqualTo("Back to club football");
        assertThat(comparison).bodyJson().extractingPath("$.categories[*].code").asArray()
                .containsExactly("SPEED", "TECHNIQUE", "PASSING", "SHOOTING", "DEFENDING", "TEAMWORK");
        // SPEED: I say 9, the others 7: I overestimate by 2 points, 20 on the card.
        assertThat(comparison).bodyJson().extractingPath("$.categories[0].selfValue").isEqualTo(9.0);
        assertThat(comparison).bodyJson().extractingPath("$.categories[0].selfRating").isEqualTo(9.0);
        assertThat(comparison).bodyJson().extractingPath("$.categories[0].othersValue").isEqualTo(7.0);
        assertThat(comparison).bodyJson().extractingPath("$.categories[0].othersRating").isEqualTo(7.0);
        assertThat(comparison).bodyJson().extractingPath("$.categories[0].gapValue").isEqualTo(2.0);
        assertThat(comparison).bodyJson().extractingPath("$.categories[0].gapRating").isEqualTo(2.0);
        // TECHNIQUE: I say 5, the others 6: I underestimate myself.
        assertThat(comparison).bodyJson().extractingPath("$.categories[1].gapValue").isEqualTo(-1.0);
        assertThat(comparison).bodyJson().extractingPath("$.categories[1].gapRating").isEqualTo(-1.0);
    }

    @Test
    void aPerfectSelfRatingShowsAsTen() {
        String match = createMatchWithScore();
        rate(match, teammates.get(0), scores(9, 9, 9));
        rate(match, teammates.get(1), scores(9, 9, 9));
        rate(match, teammates.get(2), scores(9, 9, 9));
        selfAssess(scores(10, 10, 10), null);

        MvcTestResult comparison = compare(me);

        assertThat(comparison).bodyJson().extractingPath("$.categories[0].selfRating").isEqualTo(10.0);
        assertThat(comparison).bodyJson().extractingPath("$.categories[0].gapValue").isEqualTo(1.0);
        assertThat(comparison).bodyJson().extractingPath("$.categories[0].gapRating").isEqualTo(1.0);
    }

    @Test
    void withoutEnoughRatersOnlyTheSelfViewIsShown() {
        String match = createMatchWithScore();
        rate(match, teammates.get(0), scores(7, 7, 7));
        selfAssess(scores(8, 8, 8), null);

        MvcTestResult comparison = compare(me);

        assertThat(comparison).bodyJson().extractingPath("$.categories[0].selfRating").isEqualTo(8.0);
        assertThat(comparison).bodyJson().extractingPath("$.categories[0].othersRating").isNull();
        assertThat(comparison).bodyJson().extractingPath("$.categories[0].gapValue").isNull();
        assertThat(comparison).bodyJson().extractingPath("$.categories[0].gapRating").isNull();
    }

    @Test
    void withoutSelfAssessmentOnlyTheOthersViewIsShown() {
        String match = createMatchWithScore();
        rate(match, teammates.get(0), scores(7, 7, 7));
        rate(match, teammates.get(1), scores(7, 7, 7));
        rate(match, teammates.get(2), scores(7, 7, 7));

        MvcTestResult comparison = compare(me);

        assertThat(comparison).hasStatusOk();
        assertThat(comparison).bodyJson().extractingPath("$.selfAssessedAt").isNull();
        assertThat(comparison).bodyJson().extractingPath("$.categories[0].othersRating").isEqualTo(7.0);
        assertThat(comparison).bodyJson().extractingPath("$.categories[0].selfRating").isNull();
        assertThat(comparison).bodyJson().extractingPath("$.categories[0].gapValue").isNull();
    }

    @Test
    void theCardStillIgnoresTheSelfAssessment() {
        String match = createMatchWithScore();
        rate(match, teammates.get(0), scores(6, 6, 6));
        rate(match, teammates.get(1), scores(6, 6, 6));
        rate(match, teammates.get(2), scores(6, 6, 6));
        selfAssess(scores(10, 10, 10), null);

        MvcTestResult card = mvc.get().uri("/api/players/" + me + "/card?sportCode=FOOTBALL")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(me))
                .exchange();

        // US-04: overlaying the self-assessment never changes the others' view.
        assertThat(card).bodyJson().extractingPath("$.overall").isEqualTo(6.0);
    }

    @Test
    void unknownSportIsRejected() {
        MvcTestResult result = mvc.get().uri("/api/me/card/comparison?sportCode=CURLING")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(me))
                .exchange();

        assertThat(result).hasStatus(HttpStatus.BAD_REQUEST);
    }

    @Test
    void needsALoggedInPlayer() {
        assertThat(mvc.get().uri("/api/me/card/comparison?sportCode=FOOTBALL").exchange())
                .hasStatus(HttpStatus.UNAUTHORIZED);
    }

    /** {@code speed} for SPEED, {@code others} for the five other radar categories, {@code fairPlay}. */
    private static String scores(int speed, int others, int fairPlay) {
        return """
                {"SPEED": %d, "TECHNIQUE": %d, "PASSING": %d, "SHOOTING": %d, "DEFENDING": %d,
                 "TEAMWORK": %d, "FAIR_PLAY": %d}
                """.formatted(speed, others, others, others, others, others, fairPlay);
    }

    private MvcTestResult compare(String playerId) {
        return mvc.get().uri("/api/me/card/comparison?sportCode=FOOTBALL")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(playerId))
                .exchange();
    }

    private void selfAssess(String scores, String comment) {
        String body = "{\"sportCode\": \"FOOTBALL\", \"scores\": " + scores
                + (comment == null ? "" : ", \"comment\": \"" + comment + "\"") + "}";
        MvcTestResult result = mvc.post().uri("/api/me/self-assessments")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(me))
                .contentType(MediaType.APPLICATION_JSON)
                .content(body)
                .exchange();
        assertThat(result).hasStatus(HttpStatus.CREATED);
    }

    private void rate(String matchId, String raterId, String scores) {
        MvcTestResult result = mvc.put().uri("/api/matches/" + matchId + "/ratings/" + me)
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(raterId))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"scores\": " + scores + "}")
                .exchange();
        assertThat(result).hasStatusOk();
    }

    private String createMatchWithScore() {
        List<String> sideA = new ArrayList<>(teammates);
        sideA.add(me);
        testFriends.befriend(teammates.get(0), sideA, opponents);
        MvcTestResult created = mvc.post().uri("/api/matches")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(teammates.get(0)))
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"sportCode": "FOOTBALL", "playedAt": "2026-11-26T19:00:00Z",
                         "sideA": {"playerIds": %s}, "sideB": {"playerIds": %s}}
                        """.formatted(json(sideA), json(opponents)))
                .exchange();
        assertThat(created).hasStatus(HttpStatus.CREATED);
        String matchId;
        try {
            matchId = JsonPath.read(created.getResponse().getContentAsString(), "$.id");
        } catch (Exception e) {
            throw new IllegalStateException(e);
        }
        MvcTestResult score = mvc.put().uri("/api/matches/" + matchId + "/score")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(teammates.get(0)))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"periods\": [{\"sideA\": 3, \"sideB\": 2}]}")
                .exchange();
        assertThat(score).hasStatusOk();
        // #269: rating opens once the creator validates the match.
        assertThat(mvc.post().uri("/api/matches/" + matchId + "/validation")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(teammates.get(0))).exchange()).hasStatusOk();
        // RG-04: "me" rates two opponents, so the ratings of this match show on the card.
        opponents.subList(0, 2).forEach(opponent -> {
            MvcTestResult rated = mvc.put().uri("/api/matches/" + matchId + "/ratings/" + opponent)
                    .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(me))
                    .contentType(MediaType.APPLICATION_JSON)
                    .content("{\"scores\": " + scores(6, 6, 6) + "}")
                    .exchange();
            assertThat(rated).hasStatusOk();
        });
        return matchId;
    }

    private static String json(List<String> ids) {
        return ids.stream().map(id -> "\"" + id + "\"").collect(Collectors.joining(", ", "[", "]"));
    }
}
