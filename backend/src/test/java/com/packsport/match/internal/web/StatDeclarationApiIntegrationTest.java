package com.packsport.match.internal.web;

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

import java.util.ArrayList;
import java.util.List;
import java.util.stream.Collectors;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * #350 end to end: each player declares their own goals and assists, the manager of their side
 * accepts, corrects or turns them down; only accepted stats count, under the same limits. #373:
 * the manager asks players for them, a stat may be unknown, and the sheet stays open during the
 * rating window.
 */
@SpringBootTest
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
@Transactional
class StatDeclarationApiIntegrationTest {

    @Autowired
    private MockMvcTester mvc;

    @Autowired
    private PlayerDirectory directory;

    @Autowired
    private TokenService tokens;

    @Autowired
    private JdbcTemplate jdbc;

    @Autowired
    private EntityManager entityManager;

    private TestPlayers testPlayers;
    private String creator;
    /** Side B's referent, who answers its players' declarations. */
    private String referent;
    private String bob;
    private String carl;
    private String matchId;

    @BeforeEach
    void createMatch() throws Exception {
        testPlayers = new TestPlayers(directory, tokens);
        creator = testPlayers.create("Organiser");
        List<String> sideA = new ArrayList<>(testPlayers.create(4));
        sideA.add(creator);
        List<String> sideB = testPlayers.create(5);
        referent = sideB.get(0);
        bob = sideB.get(1);
        carl = sideB.get(2);
        new TestFriends(jdbc).befriend(creator, sideA, sideB);
        MvcTestResult created = mvc.post().uri("/api/matches")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(creator))
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"sportCode": "FOOTBALL", "playedAt": "2026-11-26T19:00:00Z",
                         "sideA": {"playerIds": %s}, "sideB": {"playerIds": %s, "referentId": "%s"}}
                        """.formatted(json(sideA), json(sideB), referent))
                .exchange();
        assertThat(created).hasStatus(HttpStatus.CREATED);
        matchId = JsonPath.read(created.getResponse().getContentAsString(), "$.id");
    }

    @Test
    void aPlayerDeclaresAndTheManagerOfTheirSideAccepts() {
        score(3, 2);

        MvcTestResult declared = declare(bob, "{\"GOALS\": 1, \"ASSISTS\": 1}");

        assertThat(declared).hasStatusOk();
        assertThat(declared).bodyJson().extractingPath("$.statDeclarations[0].playerId").isEqualTo(bob);
        assertThat(declared).bodyJson().extractingPath("$.statDeclarations[0].stats.GOALS").isEqualTo(1);
        // It does not count yet.
        assertThat(declared).bodyJson().extractingPath("$.playerStats").asArray().isEmpty();
        assertThat(mine(referent)).bodyJson().extractingPath("$[0].declarationsToAnswer").isEqualTo(1);
        assertThat(mine(creator)).bodyJson().extractingPath("$[0].declarationsToAnswer").isEqualTo(0);
        assertThat(accept(creator, bob)).as("side B is its referent's").hasStatus(HttpStatus.BAD_REQUEST);
        assertThat(accept(bob, bob)).as("not their own").hasStatus(HttpStatus.BAD_REQUEST);

        MvcTestResult accepted = accept(referent, bob);

        assertThat(accepted).hasStatusOk();
        assertThat(accepted).bodyJson().extractingPath("$.playerStats[0].playerId").isEqualTo(bob);
        assertThat(accepted).bodyJson().extractingPath("$.playerStats[0].stats.ASSISTS").isEqualTo(1);
        assertThat(accepted).bodyJson().extractingPath("$.statDeclarations").asArray().isEmpty();
        assertThat(accept(referent, bob)).as("nothing left").hasStatus(HttpStatus.BAD_REQUEST);
    }

    @Test
    void aDeclarationKeepsToWhatTheSideScored() {
        score(3, 1);

        assertThat(declare(bob, "{\"GOALS\": 2}")).as("one goal scored").hasStatus(HttpStatus.BAD_REQUEST);
        assertThat(declare(bob, "{\"GOALS\": 1, \"ASSISTS\": 1}")).as("nobody assists their own goal")
                .hasStatus(HttpStatus.BAD_REQUEST);
        assertThat(declare(bob, "{\"GOALS\": -1}")).hasStatus(HttpStatus.BAD_REQUEST);
        assertThat(declare(bob, "{\"TACKLES\": 1}")).as("unknown stat").hasStatus(HttpStatus.BAD_REQUEST);
    }

    @Test
    void theSidesTotalsAreCheckedWhenAccepted() {
        score(3, 1);
        assertThat(declare(bob, "{\"GOALS\": 1}")).hasStatusOk();
        assertThat(declare(carl, "{\"GOALS\": 1}")).as("each fits on its own").hasStatusOk();
        assertThat(accept(referent, bob)).hasStatusOk();

        assertThat(accept(referent, carl)).as("two goals for one scored").hasStatus(HttpStatus.BAD_REQUEST);
    }

    @Test
    void theManagerCorrectsOrTurnsDown() {
        score(3, 2);
        declare(bob, "{\"GOALS\": 2}");
        declare(carl, "{\"GOALS\": 1}");

        // Entering the stats by hand answers the declaration with the right ones.
        MvcTestResult corrected = mvc.put().uri("/api/matches/" + matchId + "/players/" + bob + "/stats")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(referent))
                .contentType(MediaType.APPLICATION_JSON).content("{\"stats\": {\"GOALS\": 1}}").exchange();
        assertThat(corrected).hasStatusOk();
        assertThat(corrected).bodyJson().extractingPath("$.playerStats[0].stats.GOALS").isEqualTo(1);
        assertThat(corrected).bodyJson().extractingPath("$.statDeclarations[*].playerId").asArray()
                .containsExactly(carl);

        assertThat(decline(bob, carl)).as("not the manager").hasStatus(HttpStatus.BAD_REQUEST);
        assertThat(decline(referent, carl)).hasStatusOk()
                .bodyJson().extractingPath("$.statDeclarations").asArray().isEmpty();
        assertThat(decline(referent, carl)).hasStatus(HttpStatus.BAD_REQUEST);
    }

    @Test
    void onlyAPlayerOfTheMatchAfterTheScoreAndUntilTheEndOfTheRatingWindow() {
        assertThat(declare(bob, "{\"GOALS\": 0}")).as("no score yet").hasStatus(HttpStatus.BAD_REQUEST);
        score(3, 2);
        String outsider = testPlayers.create("Outsider");
        assertThat(declare(outsider, "{\"GOALS\": 1}")).hasStatus(HttpStatus.BAD_REQUEST);
        assertThat(declare(bob, "{\"GOALS\": 1}")).hasStatusOk();
        assertThat(declare(bob, "{\"GOALS\": 2}")).as("replaces the first").hasStatusOk()
                .bodyJson().extractingPath("$.statDeclarations[0].stats.GOALS").isEqualTo(2);

        MvcTestResult validated = mvc.post().uri("/api/matches/" + matchId + "/validation")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(creator)).exchange();
        assertThat(validated).hasStatusOk();
        // #373: the sheet stays open after validation, during the rating window.
        assertThat(validated).bodyJson().extractingPath("$.statsOpen").isEqualTo(true);
        assertThat(validated).bodyJson().extractingPath("$.statsCloseAt").isNotNull();
        assertThat(validated).bodyJson().extractingPath("$.statDeclarations[0].stats.GOALS").isEqualTo(2);
        assertThat(declare(bob, "{\"GOALS\": 1}")).hasStatusOk();

        // As if validated 73 hours ago: the rating window is over. Write the match, then forget it.
        entityManager.flush();
        jdbc.update("update match set validated_at = now() - interval '73 hours' where id = ?::uuid", matchId);
        entityManager.clear();

        assertThat(declare(bob, "{\"GOALS\": 1}")).hasStatus(HttpStatus.CONFLICT)
                .bodyJson().extractingPath("$.detail").asString().contains("rating window");
        assertThat(accept(referent, bob)).hasStatus(HttpStatus.CONFLICT);
    }

    /** #373: a player who does not remember says so; the manager sees it like any declaration. */
    @Test
    void aPlayerDeclaresThatTheyDontRemember() {
        score(3, 2);

        MvcTestResult declared = declare(bob, "{\"GOALS\": null, \"ASSISTS\": null}");

        assertThat(declared).hasStatusOk();
        assertThat(declared).bodyJson().extractingPath("$.statDeclarations[0].stats").asMap()
                .containsEntry("GOALS", null).containsEntry("ASSISTS", null);
        assertThat(accept(referent, bob)).hasStatusOk()
                .bodyJson().extractingPath("$.playerStats[0].stats").asMap().containsEntry("GOALS", null);
    }

    /** #373: the manager asks players for their stats; each sees it until they answer. */
    @Test
    void theManagerAsksPlayersForTheirStats() {
        assertThat(ask(referent, bob)).as("no score yet").hasStatus(HttpStatus.BAD_REQUEST);
        score(3, 2);
        assertThat(ask(creator, bob)).as("not the manager of side B").hasStatus(HttpStatus.BAD_REQUEST);

        MvcTestResult asked = ask(referent, bob, carl);

        assertThat(asked).hasStatusOk();
        assertThat(asked).bodyJson().extractingPath("$.statRequests[*].playerId").asArray()
                .containsExactlyInAnyOrder(bob, carl);
        assertThat(mine(bob)).bodyJson().extractingPath("$[0].statsAsked").isEqualTo(true);
        assertThat(mine(referent)).bodyJson().extractingPath("$[0].statsAsked").isEqualTo(false);

        assertThat(declare(bob, "{\"GOALS\": 1, \"ASSISTS\": null}")).hasStatusOk()
                .bodyJson().extractingPath("$.statRequests[*].playerId").asArray().containsExactly(carl);
        assertThat(mine(bob)).bodyJson().extractingPath("$[0].statsAsked").isEqualTo(false);
    }

    /** #373: a guest has no account to answer with: the manager fills them in. */
    @Test
    void aGuestIsNotAsked() throws Exception {
        List<String> sideA = new ArrayList<>(testPlayers.create(3));
        sideA.add(creator);
        new TestFriends(jdbc).befriend(creator, sideA, List.of());
        MvcTestResult created = mvc.post().uri("/api/matches")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(creator))
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"sportCode": "FOOTBALL", "playedAt": "2026-11-26T19:00:00Z", "playersPerSide": 5,
                         "sideA": {"playerIds": %s, "guestNames": ["Théo"]},
                         "sideB": {"playerIds": [], "guestNames": ["G1", "G2", "G3", "G4", "G5"]}}
                        """.formatted(json(sideA)))
                .exchange();
        assertThat(created).hasStatus(HttpStatus.CREATED);
        String otherMatch = JsonPath.read(created.getResponse().getContentAsString(), "$.id");
        List<String> playersA = JsonPath.read(created.getResponse().getContentAsString(), "$.sideA.playerIds");
        String guest = playersA.stream().filter(id -> !sideA.contains(id)).findFirst().orElseThrow();
        assertThat(mvc.put().uri("/api/matches/" + otherMatch + "/score")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(creator))
                .contentType(MediaType.APPLICATION_JSON).content("{\"periods\": [{\"sideA\": 1, \"sideB\": 0}]}")
                .exchange()).hasStatusOk();

        MvcTestResult asked = mvc.post().uri("/api/matches/" + otherMatch + "/stat-requests")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(creator))
                .contentType(MediaType.APPLICATION_JSON).content("{\"playerIds\": [\"" + guest + "\"]}").exchange();

        assertThat(asked).hasStatus(HttpStatus.BAD_REQUEST)
                .bodyJson().extractingPath("$.detail").asString().contains("guest");
    }

    /** #373: other stats than the declared ones tell the player, until they have seen it. */
    @Test
    void aCorrectedPlayerIsTold() {
        score(3, 2);
        declare(bob, "{\"GOALS\": 2}");
        declare(carl, "{\"GOALS\": 1}");
        accept(referent, carl);

        MvcTestResult corrected = mvc.put().uri("/api/matches/" + matchId + "/players/" + bob + "/stats")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(referent))
                .contentType(MediaType.APPLICATION_JSON).content("{\"stats\": {\"GOALS\": 1}}").exchange();

        assertThat(corrected).bodyJson().extractingPath("$.statCorrections[*].playerId").asArray()
                .containsExactly(bob);
        assertThat(mine(bob)).bodyJson().extractingPath("$[0].statsCorrected").isEqualTo(true);
        assertThat(mine(carl)).as("accepted as declared").bodyJson()
                .extractingPath("$[0].statsCorrected").isEqualTo(false);

        assertThat(mvc.post().uri("/api/matches/" + matchId + "/my-stats/correction/seen")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(bob)).exchange()).hasStatusOk()
                .bodyJson().extractingPath("$.statCorrections").asArray().isEmpty();
        assertThat(mine(bob)).bodyJson().extractingPath("$[0].statsCorrected").isEqualTo(false);
    }

    private void score(int sideA, int sideB) {
        assertThat(mvc.put().uri("/api/matches/" + matchId + "/score")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(creator))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"periods\": [{\"sideA\": " + sideA + ", \"sideB\": " + sideB + "}]}")
                .exchange()).hasStatusOk();
    }

    private MvcTestResult declare(String player, String stats) {
        return mvc.put().uri("/api/matches/" + matchId + "/my-stats")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(player))
                .contentType(MediaType.APPLICATION_JSON).content("{\"stats\": " + stats + "}").exchange();
    }

    private MvcTestResult ask(String by, String... players) {
        return mvc.post().uri("/api/matches/" + matchId + "/stat-requests")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(by))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"playerIds\": " + json(List.of(players)) + "}").exchange();
    }

    private MvcTestResult accept(String by, String player) {
        return mvc.post().uri("/api/matches/" + matchId + "/players/" + player + "/stats/declaration/acceptance")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(by)).exchange();
    }

    private MvcTestResult decline(String by, String player) {
        return mvc.delete().uri("/api/matches/" + matchId + "/players/" + player + "/stats/declaration")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(by)).exchange();
    }

    private MvcTestResult mine(String player) {
        return mvc.get().uri("/api/me/matches").header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(player)).exchange();
    }

    private static String json(List<String> ids) {
        return ids.stream().map(id -> "\"" + id + "\"").collect(Collectors.joining(", ", "[", "]"));
    }
}
