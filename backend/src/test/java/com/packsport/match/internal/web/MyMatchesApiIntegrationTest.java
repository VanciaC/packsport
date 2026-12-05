package com.packsport.match.internal.web;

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

/** "Mes matchs" end to end (US-13, #32): GET /api/me/matches. Each test is rolled back. */
@SpringBootTest
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
@Transactional
class MyMatchesApiIntegrationTest {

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
    private String creator;

    @BeforeEach
    void createCreator() {
        testPlayers = new TestPlayers(directory, tokens);
        testFriends = new TestFriends(jdbc);
        creator = testPlayers.create("Organiser");
    }

    @Test
    void listsTheMatchesICreatedWithTheirPlayers() {
        List<String> sideA = testPlayers.create(5);
        List<String> sideB = testPlayers.create(5);
        createMatch(creator, "2026-11-20T19:00:00Z", sideA, sideB, "\"guestNames\": [\"Karim\"]");

        MvcTestResult mine = myMatches(creator);

        assertThat(mine).hasStatusOk();
        assertThat(mine).bodyJson().extractingPath("$.length()").isEqualTo(1);
        assertThat(mine).bodyJson().extractingPath("$[0].location").isEqualTo("Le Five");
        assertThat(mine).bodyJson().extractingPath("$[0].sideA.players.length()").isEqualTo(5);
        assertThat(mine).bodyJson().extractingPath("$[0].sideA.players[*].displayName").asArray()
                .contains("Player 1");
        // The guest added by name is a player of side B, flagged as such.
        assertThat(mine).bodyJson().extractingPath("$[0].sideB.players[?(@.guest == true)].displayName")
                .asArray().containsExactly("Karim");
        // Only created, not played: no side of mine, but both to manage (score, stats).
        assertThat(mine).bodyJson().extractingPath("$[0].mySide").isNull();
        assertThat(mine).bodyJson().extractingPath("$[0].canManage").asArray().containsExactly("A", "B");
        assertThat(mine).bodyJson().extractingPath("$[0].score").isNull();
    }

    @Test
    void aPlayerSeesTheMatchesTheyPlayedLatestFirst() {
        List<String> sideA = testPlayers.create(5);
        List<String> sideB = testPlayers.create(5);
        String me = sideA.get(0);
        createMatch(creator, "2026-11-01T19:00:00Z", sideA, sideB, null);
        createMatch(creator, "2026-11-20T19:00:00Z", sideA, sideB, null);

        MvcTestResult mine = myMatches(me);

        assertThat(mine).bodyJson().extractingPath("$[*].playedAt").asArray()
                .containsExactly("2026-11-20T19:00:00Z", "2026-11-01T19:00:00Z");
        assertThat(mine).bodyJson().extractingPath("$[0].mySide").isEqualTo("A");
        assertThat(mine).bodyJson().extractingPath("$[0].canManage").asArray().isEmpty();
    }

    @Test
    void otherPlayersMatchesAreNotListed() {
        createMatch(creator, "2026-11-20T19:00:00Z", testPlayers.create(5), testPlayers.create(5), null);
        String stranger = testPlayers.create("Stranger");

        assertThat(myMatches(stranger)).bodyJson().extractingPath("$").asArray().isEmpty();
    }

    private void createMatch(String by, String playedAt, List<String> sideA, List<String> sideB, String sideBExtra) {
        String extra = sideBExtra == null ? "" : ", " + sideBExtra;
        // The format allows 5 players and 5 substitutes: a guest on top of 5 players fits.
        testFriends.befriend(by, sideA, sideB);
        MvcTestResult created = mvc.post().uri("/api/matches")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(by))
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {
                          "sportCode": "FOOTBALL",
                          "playedAt": "%s",
                          "location": "Le Five",
                          "sideA": {"playerIds": %s},
                          "sideB": {"playerIds": %s%s}
                        }
                        """.formatted(playedAt, json(sideA), json(sideB), extra))
                .exchange();
        assertThat(created).hasStatus(HttpStatus.CREATED);
    }

    private MvcTestResult myMatches(String playerId) {
        return mvc.get().uri("/api/me/matches")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(playerId)).exchange();
    }

    private static String json(List<String> ids) {
        return new ArrayList<>(ids).stream().map(id -> "\"" + id + "\"").collect(Collectors.joining(",", "[", "]"));
    }
}
