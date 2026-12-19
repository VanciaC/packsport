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
 * End-to-end test of #244: rating closes as soon as every player with an account has dealt with
 * each teammate and rated their own side, without waiting for the guest, the opponents or the man
 * of the match; entering the score again opens a new window. #396: the match's stats close with
 * it, once no player's declaration waits for an answer.
 */
@SpringBootTest
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
@Transactional
class EarlyClosureApiIntegrationTest {

    private static final String SIDE_SCORES = """
            {"scores": {"COHESION": 7, "COMMUNICATION": 7, "SPIRIT": 8, "ORGANISATION": 6}}
            """;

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
    private List<String> sideA;
    private List<String> sideB;

    @BeforeEach
    void createPlayers() {
        testPlayers = new TestPlayers(directory, tokens);
        testFriends = new TestFriends(jdbc);
        // Five a side: side B has four players and a guest.
        sideA = testPlayers.create(5);
        sideB = testPlayers.create(4);
    }

    @Test
    void closesOnceTheLastPlayerHasFinished() throws Exception {
        String match = createMatchWithGuest();
        String guest = guestId(match);
        List<String> sideBWithGuest = new ArrayList<>(sideB);
        sideBWithGuest.add(guest);

        finish(match, sideA, "A");
        // Side B: all but the last player deal with every teammate, the guest included; the last
        // one skips their teammates but has not rated their side yet.
        String last = sideB.getLast();
        finish(match, sideB.subList(0, sideB.size() - 1), sideBWithGuest, "B");
        for (String teammate : sideBWithGuest) {
            if (!teammate.equals(last)) {
                assertThat(skip(match, last, teammate)).hasStatus(HttpStatus.NO_CONTENT);
            }
        }
        assertThat(teamRatings(match, sideA.get(0))).bodyJson().extractingPath("$.open").isEqualTo(true);

        // The last one: the guest and the man of the match are not waited for.
        assertThat(rateSide(match, last, "B")).hasStatusOk();

        MvcTestResult closed = teamRatings(match, sideA.get(0));
        assertThat(closed).bodyJson().extractingPath("$.open").isEqualTo(false);
        assertThat(closed).bodyJson().extractingPath("$.closedEarly").isEqualTo(true);
        assertThat(closed).bodyJson().extractingPath("$.canRate").isEqualTo(false);
        // No more changes, and nothing left to rate.
        assertThat(rateSide(match, sideA.get(0), "A")).hasStatus(HttpStatus.CONFLICT);
        assertThat(skip(match, sideA.get(0), sideA.get(1))).hasStatus(HttpStatus.CONFLICT);
        assertThat(mvc.get().uri("/api/me/matches-to-rate")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(sideA.get(0))).exchange())
                .bodyJson().extractingPath("$.length()").isEqualTo(0);
        assertThat(mvc.get().uri("/api/matches/" + match + "/man-of-the-match")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(sideA.get(0))).exchange())
                .bodyJson().extractingPath("$.open").isEqualTo(false);

        // #269: rating opened once the match was validated; its score can't change any more, so
        // the window never opens again.
        assertThat(mvc.put().uri("/api/matches/" + match + "/score")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(sideA.get(0)))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"periods\": [{\"sideA\": 5, \"sideB\": 2}]}")
                .exchange()).hasStatus(HttpStatus.CONFLICT);
    }

    @Test
    void staysOpenWhileOnePlayerHasNotRatedTheirSide() throws Exception {
        String match = createMatchWithGuest();
        String guest = guestId(match);
        List<String> sideBWithGuest = new ArrayList<>(sideB);
        sideBWithGuest.add(guest);
        finish(match, sideA, "A");
        // Side B deals with every teammate, but rates side A instead of their own.
        for (String rater : sideB) {
            for (String teammate : sideBWithGuest) {
                if (!teammate.equals(rater)) {
                    skip(match, rater, teammate);
                }
            }
            assertThat(rateSide(match, rater, "A")).hasStatusOk();
        }

        MvcTestResult open = teamRatings(match, sideA.get(0));
        assertThat(open).bodyJson().extractingPath("$.open").isEqualTo(true);
        assertThat(open).bodyJson().extractingPath("$.closedEarly").isEqualTo(false);
    }

    @Test
    void theStatsStayOpenWhileADeclarationWaitsThenCloseWithRating() throws Exception {
        // #396: validated with one goal out of four entered; rating opened at once.
        String match = createMatchWithGuest();
        String guest = guestId(match);
        List<String> sideBWithGuest = new ArrayList<>(sideB);
        sideBWithGuest.add(guest);
        String creator = sideA.get(0);
        String farid = sideA.get(1);
        assertThat(putStats(match, creator, sideA.get(2), "{\"GOALS\": 1}")).hasStatusOk();

        // Farid declares his goals, then everyone rates: rating closes, the stats wait for the answer.
        assertThat(mvc.put().uri("/api/matches/" + match + "/my-stats")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(farid))
                .contentType(MediaType.APPLICATION_JSON).content("{\"stats\": {\"GOALS\": 2}}").exchange())
                .hasStatusOk();
        finish(match, sideA, "A");
        finish(match, sideB, sideBWithGuest, "B");
        assertThat(teamRatings(match, creator)).bodyJson().extractingPath("$.closedEarly").isEqualTo(true);
        assertThat(matchOf(match, creator)).bodyJson().extractingPath("$.statsOpen").isEqualTo(true);

        MvcTestResult accepted = mvc.post()
                .uri("/api/matches/" + match + "/players/" + farid + "/stats/declaration/acceptance")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(creator)).exchange();
        assertThat(accepted).hasStatusOk();
        assertThat(accepted).bodyJson().extractingPath("$.statsOpen").isEqualTo(false);

        // Nothing waits any more: the stats closed with rating.
        assertThat(putStats(match, creator, sideA.get(3), "{\"GOALS\": 1}")).hasStatus(HttpStatus.CONFLICT);
    }

    private MvcTestResult putStats(String match, String by, String player, String stats) {
        return mvc.put().uri("/api/matches/" + match + "/players/" + player + "/stats")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(by))
                .contentType(MediaType.APPLICATION_JSON).content("{\"stats\": " + stats + "}").exchange();
    }

    private MvcTestResult matchOf(String match, String viewer) {
        return mvc.get().uri("/api/matches/" + match)
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(viewer)).exchange();
    }

    /** Each of {@code raters} skips every other player of {@code side} and rates that side. */
    private void finish(String match, List<String> raters, List<String> side, String sideName) {
        for (String rater : raters) {
            for (String teammate : side) {
                if (!teammate.equals(rater)) {
                    assertThat(skip(match, rater, teammate)).hasStatus(HttpStatus.NO_CONTENT);
                }
            }
            assertThat(rateSide(match, rater, sideName)).hasStatusOk();
        }
    }

    private void finish(String match, List<String> side, String sideName) {
        finish(match, side, side, sideName);
    }

    private MvcTestResult skip(String match, String rater, String skipped) {
        return mvc.put().uri("/api/matches/" + match + "/ratings/" + skipped + "/skip")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(rater))
                .exchange();
    }

    private MvcTestResult rateSide(String match, String rater, String side) {
        return mvc.put().uri("/api/matches/" + match + "/team-ratings/" + side)
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(rater))
                .contentType(MediaType.APPLICATION_JSON)
                .content(SIDE_SCORES)
                .exchange();
    }

    private MvcTestResult teamRatings(String match, String viewer) {
        return mvc.get().uri("/api/matches/" + match + "/team-ratings")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(viewer))
                .exchange();
    }

    private String createMatchWithGuest() throws Exception {
        testFriends.befriend(sideA.get(0), sideA, sideB);
        MvcTestResult created = mvc.post().uri("/api/matches")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(sideA.get(0)))
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"sportCode": "FOOTBALL", "playedAt": "2026-11-26T19:00:00Z",
                         "sideA": {"playerIds": %s},
                         "sideB": {"playerIds": %s, "guestNames": ["Karim"]}}
                        """.formatted(json(sideA), json(sideB)))
                .exchange();
        assertThat(created).hasStatus(HttpStatus.CREATED);
        String match = JsonPath.read(created.getResponse().getContentAsString(), "$.id");
        putScore(match, 4);
        return match;
    }

    private String guestId(String match) throws Exception {
        MvcTestResult found = mvc.get().uri("/api/matches/" + match)
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(sideA.get(0)))
                .exchange();
        List<String> ids = JsonPath.read(found.getResponse().getContentAsString(), "$.sideB.playerIds");
        return ids.stream().filter(id -> !sideB.contains(id)).findFirst().orElseThrow();
    }

    private void putScore(String match, int sideAGoals) {
        assertThat(mvc.put().uri("/api/matches/" + match + "/score")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(sideA.get(0)))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"periods\": [{\"sideA\": %d, \"sideB\": 2}]}".formatted(sideAGoals))
                .exchange()).hasStatusOk();
        // #269: rating opens once the creator validates the match.
        assertThat(mvc.post().uri("/api/matches/" + match + "/validation")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(sideA.get(0))).exchange()).hasStatusOk();
    }

    private static String json(List<String> ids) {
        return ids.stream().map(id -> "\"" + id + "\"").collect(Collectors.joining(", ", "[", "]"));
    }
}
