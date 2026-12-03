package com.packsport.team.internal.web;

import com.jayway.jsonpath.JsonPath;
import com.packsport.TestCenters;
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
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.assertj.MockMvcTester;
import org.springframework.test.web.servlet.assertj.MvcTestResult;
import org.springframework.transaction.annotation.Transactional;

import java.io.UnsupportedEncodingException;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * End-to-end test of US-53: FC Boulot (Farid, captain, and four guests) challenges Les Bleus
 * (Alice, captain, Bob, and two guests). Les Bleus is found by a full handle, any member answers,
 * and accepting creates the match. Each test is rolled back.
 */
@SpringBootTest
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
@Transactional
class TeamChallengeApiIntegrationTest {

    private static final Instant NEXT_WEEK = Instant.now().plus(7, ChronoUnit.DAYS).truncatedTo(ChronoUnit.SECONDS);

    @Autowired
    private MockMvcTester mvc;

    @Autowired
    private PlayerDirectory directory;

    @Autowired
    private TokenService tokens;

    @Autowired
    private JdbcTemplate jdbc;

    private TestPlayers testPlayers;
    private String farid;
    private String alice;
    private String bob;
    private String outsider;
    private String boulot;
    private String bleus;
    private String bleusHandle;

    @BeforeEach
    void createTeams() throws Exception {
        testPlayers = new TestPlayers(directory, tokens);
        farid = testPlayers.create("Farid");
        alice = testPlayers.create("Alice");
        bob = testPlayers.create("Bob");
        outsider = testPlayers.create("Inconnu");
        boulot = createTeam(farid, "FC Boulot");
        MvcTestResult created = mvc.post().uri("/api/teams")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(alice))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"sportCode\": \"FOOTBALL\", \"name\": \"Les Bleus\"}")
                .exchange();
        bleus = read(created, "$.id");
        bleusHandle = read(created, "$.handle");
        for (String guest : new String[] {"Max", "Sam", "Léo", "Tom"}) {
            post(farid, "/api/teams/" + boulot + "/guests", "{\"name\": \"" + guest + "\"}");
        }
        for (String guest : new String[] {"Tonton", "Jo"}) {
            post(alice, "/api/teams/" + bleus + "/guests", "{\"name\": \"" + guest + "\"}");
        }
        post(alice, "/api/teams/" + bleus + "/invitations", "{\"handle\": \"" + handle(bob) + "\"}");
        mvc.put().uri("/api/me/team-invitations/" + bleus)
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(bob)).exchange();
    }

    @Test
    void aTeamIsFoundByItsFullHandleOrAPlayerOfIt() {
        assertThat(bleusHandle).matches("Les Bleus#[A-Z0-9]{3}");

        MvcTestResult byTeam = byHandle(bleusHandle.toLowerCase());
        assertThat(byTeam).bodyJson().extractingPath("$[*].id").asArray().containsExactly(bleus);
        assertThat(byTeam).bodyJson().extractingPath("$[0].memberCount").isEqualTo(4);

        MvcTestResult byPlayer = byHandle(handle(bob));
        assertThat(byPlayer).bodyJson().extractingPath("$[*].id").asArray().containsExactly(bleus);

        // Never a part of a name.
        assertThat(byHandle("Les Bleus")).bodyJson()
                .extractingPath("$.length()").isEqualTo(0);
    }

    @Test
    void anAcceptedChallengeCreatesTheMatchWithBothTeams() throws Exception {
        MvcTestResult sent = challenge(farid, boulot, bleus, NEXT_WEEK);
        assertThat(sent).hasStatus(HttpStatus.CREATED);
        assertThat(sent).bodyJson().extractingPath("$.status").isEqualTo("PENDING");
        assertThat(sent).bodyJson().extractingPath("$.playersPerSide").isEqualTo(5);
        String id = read(sent, "$.id");

        // Any member of Les Bleus sees it, not only the captain.
        MvcTestResult received = get(bob, "/api/me/challenges");
        assertThat(received).bodyJson().extractingPath("$.received[0].challenger.name").isEqualTo("FC Boulot");
        assertThat(received).bodyJson().extractingPath("$.received[0].sentByName").isEqualTo("Farid");
        assertThat(get(farid, "/api/me/challenges")).bodyJson().extractingPath("$.sent[0].id").isEqualTo(id);

        assertThat(answer(outsider, id)).hasStatus(HttpStatus.FORBIDDEN);
        assertThat(answer(farid, id)).hasStatus(HttpStatus.FORBIDDEN);

        MvcTestResult accepted = answer(bob, id);
        assertThat(accepted).hasStatusOk();
        assertThat(accepted).bodyJson().extractingPath("$.status").isEqualTo("ACCEPTED");
        String match = read(accepted, "$.matchId");

        MvcTestResult created = get(bob, "/api/matches/" + match);
        assertThat(created).bodyJson().extractingPath("$.playedAt").isEqualTo(NEXT_WEEK.toString());
        assertThat(created).bodyJson().extractingPath("$.location").isEqualTo("Le Five Paris 13");
        assertThat(created).bodyJson().extractingPath("$.sideA.name").isEqualTo("FC Boulot");
        assertThat(created).bodyJson().extractingPath("$.sideA.teamId").isEqualTo(boulot);
        assertThat(created).bodyJson().extractingPath("$.sideA.referentId").isEqualTo(farid);
        assertThat(created).bodyJson().extractingPath("$.sideA.playerIds.length()").isEqualTo(5);
        // Les Bleus has four members, guests included: fewer than the format, completed until kickoff.
        assertThat(created).bodyJson().extractingPath("$.sideB.name").isEqualTo("Les Bleus");
        assertThat(created).bodyJson().extractingPath("$.sideB.teamId").isEqualTo(bleus);
        assertThat(created).bodyJson().extractingPath("$.sideB.referentId").isEqualTo(bob);
        assertThat(created).bodyJson().extractingPath("$.sideB.playerIds").asArray().hasSize(4).contains(alice, bob);

        assertThat(answer(alice, id)).hasStatus(HttpStatus.CONFLICT);
        assertThat(get(alice, "/api/me/challenges")).bodyJson().extractingPath("$.received.length()").isEqualTo(0);
        assertThat(get(farid, "/api/me/challenges")).bodyJson().extractingPath("$.sent[0].matchId").isEqualTo(match);
    }

    @Test
    void theMatchOfAChallengeKeepsItsCenter() throws Exception {
        UUID center = TestCenters.create(jdbc, "UrbanSoccer Toulouse", "Toulouse");
        MvcTestResult sent = post(farid, "/api/teams/" + boulot + "/challenges", "{\"opponentTeamId\": \"" + bleus
                + "\", \"playedAt\": \"" + NEXT_WEEK + "\", \"centerId\": \"" + center + "\"}");
        assertThat(sent).hasStatus(HttpStatus.CREATED);
        assertThat(sent).bodyJson().extractingPath("$.centerId").isEqualTo(center.toString());
        assertThat(sent).bodyJson().extractingPath("$.location").isEqualTo("UrbanSoccer Toulouse");

        String match = read(answer(bob, read(sent, "$.id")), "$.matchId");
        MvcTestResult created = get(bob, "/api/matches/" + match);
        assertThat(created).bodyJson().extractingPath("$.centerId").isEqualTo(center.toString());
        assertThat(created).bodyJson().extractingPath("$.location").isEqualTo("UrbanSoccer Toulouse");

        assertThat(post(farid, "/api/teams/" + boulot + "/challenges", "{\"opponentTeamId\": \"" + bleus
                + "\", \"playedAt\": \"" + NEXT_WEEK + "\", \"centerId\": \"" + UUID.randomUUID() + "\"}"))
                .hasStatus(HttpStatus.BAD_REQUEST);
    }

    @Test
    void theChallengedTeamDeclinesOrTheChallengerTakesItBack() throws Exception {
        String declined = read(challenge(farid, boulot, bleus, NEXT_WEEK), "$.id");
        assertThat(decline(outsider, declined)).hasStatus(HttpStatus.FORBIDDEN);
        assertThat(decline(alice, declined)).hasStatus(HttpStatus.NO_CONTENT);
        assertThat(get(farid, "/api/me/challenges")).bodyJson().extractingPath("$.sent[0].status").isEqualTo("DECLINED");
        assertThat(answer(bob, declined)).hasStatus(HttpStatus.CONFLICT);

        String takenBack = read(challenge(farid, boulot, bleus, NEXT_WEEK.plus(1, ChronoUnit.DAYS)), "$.id");
        assertThat(decline(farid, takenBack)).hasStatus(HttpStatus.NO_CONTENT);
        assertThat(get(alice, "/api/me/challenges")).bodyJson().extractingPath("$.received.length()").isEqualTo(0);
        assertThat(decline(farid, takenBack)).hasStatus(HttpStatus.NOT_FOUND);
    }

    @Test
    void onlyAMemberChallengesAnotherTeamToAMatchToCome() {
        assertThat(challenge(outsider, boulot, bleus, NEXT_WEEK)).hasStatus(HttpStatus.FORBIDDEN);
        assertThat(challenge(farid, boulot, boulot, NEXT_WEEK)).hasStatus(HttpStatus.BAD_REQUEST);
        assertThat(challenge(farid, boulot, bleus, Instant.now().minus(1, ChronoUnit.DAYS)))
                .hasStatus(HttpStatus.BAD_REQUEST);
        assertThat(challenge(farid, boulot, UUID.randomUUID().toString(), NEXT_WEEK))
                .hasStatus(HttpStatus.BAD_REQUEST);
        assertThat(challenge(farid, UUID.randomUUID().toString(), bleus, NEXT_WEEK)).hasStatus(HttpStatus.NOT_FOUND);
        assertThat(post(farid, "/api/teams/" + boulot + "/challenges", "{\"opponentTeamId\": \"" + bleus
                + "\", \"playedAt\": \"" + NEXT_WEEK + "\", \"playersPerSide\": 6}"))
                .hasStatus(HttpStatus.BAD_REQUEST);
    }

    private MvcTestResult challenge(String by, String team, String opponent, Instant playedAt) {
        return post(by, "/api/teams/" + team + "/challenges", "{\"opponentTeamId\": \"" + opponent
                + "\", \"playedAt\": \"" + playedAt + "\", \"location\": \"Le Five Paris 13\"}");
    }

    /** The handle as a query parameter, encoded: a bare "#" would start the URL's fragment. */
    private MvcTestResult byHandle(String handle) {
        return mvc.get().uri("/api/teams/by-handle").param("handle", handle)
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(farid)).exchange();
    }

    private MvcTestResult answer(String by, String challenge) {
        return mvc.put().uri("/api/me/challenges/" + challenge)
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(by)).exchange();
    }

    private MvcTestResult decline(String by, String challenge) {
        return mvc.delete().uri("/api/me/challenges/" + challenge)
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(by)).exchange();
    }

    private String createTeam(String by, String name) throws UnsupportedEncodingException {
        return read(post(by, "/api/teams", "{\"sportCode\": \"FOOTBALL\", \"name\": \"" + name + "\"}"), "$.id");
    }

    private String handle(String playerId) {
        return directory.findProfile(UUID.fromString(playerId)).orElseThrow().handle();
    }

    private MvcTestResult post(String by, String uri, String body) {
        return mvc.post().uri(uri)
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(by))
                .contentType(MediaType.APPLICATION_JSON)
                .content(body)
                .exchange();
    }

    private MvcTestResult get(String by, String uri) {
        return mvc.get().uri(uri).header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(by)).exchange();
    }

    private static String read(MvcTestResult result, String path) throws UnsupportedEncodingException {
        return JsonPath.read(result.getResponse().getContentAsString(), path);
    }
}
