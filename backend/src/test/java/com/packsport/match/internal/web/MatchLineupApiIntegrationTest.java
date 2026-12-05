package com.packsport.match.internal.web;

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

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.stream.Collectors;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * End-to-end test of #210: until kickoff, the manager of a side adds guests to it and takes out
 * players who won't come. Side B has a referent; the creator manages side A.
 */
@SpringBootTest
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
@Transactional
class MatchLineupApiIntegrationTest {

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
    private String creator;
    private String referentB;

    @BeforeEach
    void createPlayers() {
        testPlayers = new TestPlayers(directory, tokens);
        testFriends = new TestFriends(jdbc);
        sideA = testPlayers.create(3);
        sideB = testPlayers.create(5);
        creator = sideA.getFirst();
        referentB = sideB.getFirst();
    }

    @Test
    void theManagerAddsAGuestAndTakesOutSomeoneAbsent() {
        String match = createMatch(Instant.now().plus(2, ChronoUnit.DAYS));

        MvcTestResult added = addGuest(creator, match, "A", "Momo");
        assertThat(added).hasStatusOk();
        assertThat(added).bodyJson().extractingPath("$.sideA.playerIds.length()").isEqualTo(4);

        MvcTestResult mine = get(creator, "/api/me/matches");
        assertThat(mine).bodyJson().extractingPath("$[0].canEditLineup").isEqualTo(List.of("A"));
        assertThat(mine).bodyJson().extractingPath("$[0].sideB.referentId").isEqualTo(referentB);
        assertThat(mine).bodyJson().extractingPath("$[0].sideA.players[?(@.guest == true)].displayName")
                .isEqualTo(List.of("Momo"));

        MvcTestResult removed = remove(referentB, match, sideB.get(3));
        assertThat(removed).hasStatusOk();
        assertThat(removed).bodyJson().extractingPath("$.sideB.playerIds.length()").isEqualTo(4);
        assertThat(get(sideB.get(3), "/api/me/matches")).bodyJson().extractingPath("$.length()").isEqualTo(0);
    }

    @Test
    void onlyTheManagerOfTheSide() {
        String match = createMatch(Instant.now().plus(2, ChronoUnit.DAYS));

        // The creator manages A, not B: B has its referent.
        assertThat(addGuest(creator, match, "B", "Momo")).hasStatus(HttpStatus.FORBIDDEN);
        assertThat(remove(creator, match, sideB.get(1))).hasStatus(HttpStatus.FORBIDDEN);
        // A player of side A who is not its manager.
        assertThat(remove(sideA.get(1), match, sideA.get(2))).hasStatus(HttpStatus.FORBIDDEN);
        // The referent stays in the match.
        assertThat(remove(referentB, match, referentB)).hasStatus(HttpStatus.BAD_REQUEST);
        // Not in the match, and a blank name.
        assertThat(remove(creator, match, testPlayers.create("Dehors"))).hasStatus(HttpStatus.BAD_REQUEST);
        assertThat(addGuest(creator, match, "A", " ")).hasStatus(HttpStatus.BAD_REQUEST);
    }

    @Test
    void aFullSideTakesNoGuest() {
        String match = createMatch(Instant.now().plus(2, ChronoUnit.DAYS));
        // 5 starters and 5 substitutes: side A has 3, room for 7.
        for (int i = 1; i <= 7; i++) {
            assertThat(addGuest(creator, match, "A", "Invité " + i)).hasStatusOk();
        }
        assertThat(addGuest(creator, match, "A", "De trop")).hasStatus(HttpStatus.BAD_REQUEST);
    }

    @Test
    void afterKickoffOnlyAGuestCompletesASideUntilTheMatchIsValidated() {
        // Created as played: its sides must be full.
        sideA = testPlayers.create(5);
        creator = sideA.getFirst();
        String match = createMatch(Instant.now().minus(1, ChronoUnit.HOURS));

        // #269: an invited player declined or a friend withdrew: a guest takes the spot.
        assertThat(addGuest(creator, match, "A", "Momo")).hasStatusOk();
        assertThat(remove(creator, match, sideA.get(1))).hasStatus(HttpStatus.CONFLICT);
        assertThat(get(creator, "/api/me/matches")).bodyJson()
                .extractingPath("$[0].canEditLineup.length()").isEqualTo(0);

        assertThat(mvc.put().uri("/api/matches/" + match + "/score")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(creator))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"periods\": [{\"sideA\": 1, \"sideB\": 0}]}")
                .exchange()).hasStatusOk();
        assertThat(mvc.post().uri("/api/matches/" + match + "/validation")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(creator)).exchange()).hasStatusOk();
        assertThat(addGuest(creator, match, "A", "Trop tard")).hasStatus(HttpStatus.CONFLICT);
    }

    private MvcTestResult addGuest(String by, String match, String side, String name) {
        return mvc.post().uri("/api/matches/" + match + "/sides/" + side + "/guests")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(by))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"name\": \"" + name + "\"}")
                .exchange();
    }

    private MvcTestResult remove(String by, String match, String playerId) {
        return mvc.delete().uri("/api/matches/" + match + "/players/" + playerId)
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(by))
                .exchange();
    }

    private MvcTestResult get(String playerId, String uri) {
        return mvc.get().uri(uri).header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(playerId)).exchange();
    }

    private String createMatch(Instant playedAt) {
        testFriends.befriend(creator, sideA, sideB);
        MvcTestResult created = mvc.post().uri("/api/matches")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(creator))
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"sportCode": "FOOTBALL", "playedAt": "%s",
                         "sideA": {"playerIds": %s},
                         "sideB": {"playerIds": %s, "referentId": "%s"}}
                        """.formatted(playedAt, json(sideA), json(sideB), referentB))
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
