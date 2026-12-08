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
 * End-to-end test of US-55: the players of a match rate the collective performance of their side,
 * and of the other one if they wish; each criterion shows its median from three raters (RG-09);
 * a team gathers the ratings of the sides it played.
 */
@SpringBootTest
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
@Transactional
class TeamRatingApiIntegrationTest {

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
    void theMedianShowsFromThreeRaters() {
        String match = createMatchWithScore();

        assertThat(rate(match, sideA.get(0), "A", scores(6, 7, 8, 9))).hasStatusOk();
        MvcTestResult two = rate(match, sideA.get(1), "A", scores(8, 7, 8, 9));
        assertThat(two).hasStatusOk();
        // Two raters: nothing shown yet, so nobody can work out who gave what.
        assertThat(two).bodyJson().extractingPath("$.sides[0].scores[0].value").isNull();
        assertThat(two).bodyJson().extractingPath("$.sides[0].given.COHESION").isEqualTo(8.0);
        // An opponent rates side A too.
        assertThat(rate(match, sideB.get(0), "A", scores(7.5, 7, 8, 9))).hasStatusOk();

        MvcTestResult ratings = get(sideA.get(2), "/api/matches/" + match + "/team-ratings");
        assertThat(ratings).hasStatusOk();
        assertThat(ratings).bodyJson().extractingPath("$.canRate").isEqualTo(true);
        assertThat(ratings).bodyJson().extractingPath("$.mySide").isEqualTo("A");
        assertThat(ratings).bodyJson().extractingPath("$.categories[0].code").isEqualTo("COHESION");
        assertThat(ratings).bodyJson().extractingPath("$.sides[0].raterCount").isEqualTo(3);
        // 6, 7.5, 8: the median is 7.5.
        assertThat(ratings).bodyJson().extractingPath("$.sides[0].scores[0].value").isEqualTo(7.5);
        assertThat(ratings).bodyJson().extractingPath("$.sides[0].given").isNull();
        assertThat(ratings).bodyJson().extractingPath("$.sides[1].raterCount").isEqualTo(0);
    }

    @Test
    void sendingAgainReplacesTheRating() {
        String match = createMatchWithScore();
        rate(match, sideA.get(0), "A", scores(6, 7, 8, 9));

        MvcTestResult changed = rate(match, sideA.get(0), "A", scores(3, 7, 8, 9));

        assertThat(changed).bodyJson().extractingPath("$.sides[0].raterCount").isEqualTo(1);
        assertThat(changed).bodyJson().extractingPath("$.sides[0].given.COHESION").isEqualTo(3.0);
    }

    @Test
    void onlyPlayersOfTheMatchWithEveryCriterionWhileRatingIsOpen() {
        String match = createMatch();
        // No score yet.
        assertThat(rate(match, sideA.get(0), "A", scores(6, 7, 8, 9))).hasStatus(HttpStatus.CONFLICT);
        putScore(match);

        assertThat(rate(match, testPlayers.create("Dehors"), "A", scores(6, 7, 8, 9)))
                .hasStatus(HttpStatus.BAD_REQUEST);
        assertThat(rate(match, sideA.get(0), "A", "{\"scores\": {\"COHESION\": 7}}"))
                .hasStatus(HttpStatus.BAD_REQUEST);
        assertThat(rate(match, sideA.get(0), "A", scores(6, 7, 8, 7.3))).hasStatus(HttpStatus.BAD_REQUEST);

        moveScoreEnteredAt(match, "73 hours");
        assertThat(rate(match, sideA.get(0), "A", scores(6, 7, 8, 9))).hasStatus(HttpStatus.CONFLICT);
        assertThat(get(sideA.get(0), "/api/matches/" + match + "/team-ratings")).bodyJson()
                .extractingPath("$.canRate").isEqualTo(false);
    }

    @Test
    void aTeamGathersTheRatingsOfTheSidesItPlayed() throws Exception {
        String team = createTeam(sideA.get(0));
        String first = createMatchWithScore();
        String second = createMatchWithScore();
        entityManager.flush();
        jdbc.update("UPDATE match SET side_a_team_id = ? WHERE id IN (?, ?)", UUID.fromString(team),
                UUID.fromString(first), UUID.fromString(second));
        entityManager.clear();

        // First match: 6, 7, 8 → 7. Second: 9, 9, 10 → 9. The team: (7 + 9) / 2 = 8.
        rate(first, sideA.get(0), "A", scores(6, 5, 5, 5));
        rate(first, sideA.get(1), "A", scores(7, 5, 5, 5));
        rate(first, sideB.get(0), "A", scores(8, 5, 5, 5));
        rate(second, sideA.get(0), "A", scores(9, 5, 5, 5));
        rate(second, sideA.get(1), "A", scores(9, 5, 5, 5));
        rate(second, sideA.get(2), "A", scores(10, 5, 5, 5));
        // Side B is not the team: left out.
        rate(second, sideA.get(0), "B", scores(1, 1, 1, 1));

        MvcTestResult summary = get(sideB.get(4), "/api/teams/" + team + "/team-ratings");
        assertThat(summary).hasStatusOk();
        assertThat(summary).bodyJson().extractingPath("$.matchCount").isEqualTo(2);
        assertThat(summary).bodyJson().extractingPath("$.raterCount").isEqualTo(4);
        assertThat(summary).bodyJson().extractingPath("$.scores[0].code").isEqualTo("COHESION");
        assertThat(summary).bodyJson().extractingPath("$.scores[0].value").isEqualTo(8.0);

        String other = createTeam(sideB.get(0));
        assertThat(get(sideB.get(0), "/api/teams/" + other + "/team-ratings")).bodyJson()
                .extractingPath("$.scores.length()").isEqualTo(0);
    }

    /** The four football criteria, in display order. */
    private static String scores(double cohesion, double communication, double spirit, double organisation) {
        return """
                {"scores": {"COHESION": %s, "COMMUNICATION": %s, "SPIRIT": %s, "ORGANISATION": %s}}
                """.formatted(cohesion, communication, spirit, organisation);
    }

    private MvcTestResult rate(String matchId, String raterId, String side, String body) {
        return mvc.put().uri("/api/matches/" + matchId + "/team-ratings/" + side)
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(raterId))
                .contentType(MediaType.APPLICATION_JSON)
                .content(body)
                .exchange();
    }

    private MvcTestResult get(String playerId, String uri) {
        return mvc.get().uri(uri).header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(playerId)).exchange();
    }

    private void moveScoreEnteredAt(String matchId, String ago) {
        entityManager.flush();
        jdbc.update("UPDATE match SET score_entered_at = now() - CAST(? AS INTERVAL), validated_at = now() - CAST(? AS INTERVAL) WHERE id = ?",
                ago, ago, UUID.fromString(matchId));
        entityManager.clear();
    }

    private String createTeam(String captain) throws Exception {
        MvcTestResult created = mvc.post().uri("/api/teams")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(captain))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"sportCode\": \"FOOTBALL\", \"name\": \"FC Boulot\"}")
                .exchange();
        assertThat(created).hasStatus(HttpStatus.CREATED);
        return JsonPath.read(created.getResponse().getContentAsString(), "$.id");
    }

    private String createMatchWithScore() {
        String matchId = createMatch();
        putScore(matchId);
        return matchId;
    }

    private String createMatch() {
        testFriends.befriend(sideA.get(0), sideA, sideB);
        MvcTestResult created = mvc.post().uri("/api/matches")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(sideA.get(0)))
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"sportCode": "FOOTBALL", "playedAt": "2026-11-26T19:00:00Z",
                         "sideA": {"playerIds": %s}, "sideB": {"playerIds": %s}}
                        """.formatted(json(sideA), json(sideB)))
                .exchange();
        assertThat(created).hasStatus(HttpStatus.CREATED);
        try {
            return JsonPath.read(created.getResponse().getContentAsString(), "$.id");
        } catch (Exception e) {
            throw new IllegalStateException(e);
        }
    }

    private void putScore(String matchId) {
        assertThat(mvc.put().uri("/api/matches/" + matchId + "/score")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(sideA.get(0)))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"periods\": [{\"sideA\": 4, \"sideB\": 2}]}")
                .exchange()).hasStatusOk();
        // #269: rating opens once the creator validates the match.
        assertThat(mvc.post().uri("/api/matches/" + matchId + "/validation")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(sideA.get(0))).exchange()).hasStatusOk();
    }

    private static String json(List<String> ids) {
        return ids.stream().map(id -> "\"" + id + "\"").collect(Collectors.joining(", ", "[", "]"));
    }
}
