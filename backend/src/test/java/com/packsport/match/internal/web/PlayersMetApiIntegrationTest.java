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
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.assertj.MockMvcTester;
import org.springframework.test.web.servlet.assertj.MvcTestResult;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.stream.Collectors;
import java.util.stream.Stream;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * #358 end to end: the players met in matches already played are suggested as friends, the most
 * matches in common first; friends, requests pending, guests and matches to come are left out.
 */
@SpringBootTest
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
@Transactional
class PlayersMetApiIntegrationTest {

    @Autowired
    private MockMvcTester mvc;

    @Autowired
    private PlayerDirectory directory;

    @Autowired
    private TokenService tokens;

    @Autowired
    private JdbcTemplate jdbc;

    private TestPlayers testPlayers;
    /** Creates the matches; Alice's only friend. */
    private String carl;
    private String alice;
    /** With Alice twice. */
    private List<String> mates;
    /** Against Alice: the first four twice, the last once. */
    private List<String> opponents;

    @BeforeEach
    void playTwoMatches() {
        testPlayers = new TestPlayers(directory, tokens);
        carl = testPlayers.create("Carl");
        alice = testPlayers.create("Alice");
        mates = testPlayers.create(3);
        opponents = testPlayers.create(5);
        String newcomer = testPlayers.create("Newcomer");
        new TestFriends(jdbc).befriend(carl, List.of(alice), mates, opponents, List.of(newcomer));
        List<String> sideA = Stream.concat(Stream.of(carl, alice), mates.stream()).toList();
        create(Instant.now().minus(Duration.ofDays(3)), sideA, opponents, "[]");
        create(Instant.now().minus(Duration.ofDays(1)), sideA, opponents.subList(0, 4), "[\"Tonton\"]");
        // To come: not met yet.
        create(Instant.now().plus(Duration.ofDays(2)), List.of(carl, alice, newcomer, mates.get(0), mates.get(1)),
                opponents, "[]");
    }

    @Test
    void thePlayersMetComeFirstWhenMetMost() {
        MvcTestResult found = suggestions(alice);

        assertThat(found).hasStatusOk();
        assertThat(found).bodyJson().extractingPath("$").asArray().hasSize(8);
        // Carl is her friend, the guest has no account, the newcomer is only in a match to come.
        assertThat(found).bodyJson().extractingPath("$[*].playerId").asArray()
                .doesNotContain(carl, alice).containsAll(mates).containsAll(opponents);
        assertThat(found).bodyJson().extractingPath("$[*].displayName").asArray()
                .doesNotContain("Tonton", "Newcomer");
        assertThat(found).bodyJson().extractingPath("$[7].playerId").isEqualTo(opponents.get(4));
        assertThat(found).bodyJson().extractingPath("$[7].against").isEqualTo(1);
    }

    @Test
    void eachSaysHowTheyMet() {
        MvcTestResult found = suggestions(alice);

        assertThat(found).bodyJson().extractingPath("$[?(@.playerId == '" + mates.get(0) + "')].together")
                .asArray().containsExactly(2);
        assertThat(found).bodyJson().extractingPath("$[?(@.playerId == '" + mates.get(0) + "')].against")
                .asArray().containsExactly(0);
        assertThat(found).bodyJson().extractingPath("$[?(@.playerId == '" + opponents.get(0) + "')].against")
                .asArray().containsExactly(2);
    }

    @Test
    void aRequestPendingEitherWayLeavesThemOut() {
        assertThat(mvc.put().uri("/api/me/friends/" + mates.get(0))
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(alice)).exchange()).hasStatusOk();
        assertThat(mvc.put().uri("/api/me/friends/" + alice)
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(opponents.get(0))).exchange()).hasStatusOk();

        assertThat(suggestions(alice)).bodyJson().extractingPath("$[*].playerId").asArray()
                .doesNotContain(mates.get(0), opponents.get(0)).hasSize(6);
    }

    @Test
    void nothingBeforeAMatchPlayed() {
        String lonely = testPlayers.create("Lonely");
        assertThat(suggestions(lonely)).bodyJson().extractingPath("$").asArray().isEmpty();
    }

    private void create(Instant playedAt, List<String> sideA, List<String> sideB, String guestsB) {
        MvcTestResult created = mvc.post().uri("/api/matches")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(carl))
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"sportCode": "FOOTBALL", "playedAt": "%s",
                         "sideA": {"playerIds": %s}, "sideB": {"playerIds": %s, "guestNames": %s}}
                        """.formatted(playedAt, json(sideA), json(sideB), guestsB))
                .exchange();
        assertThat(created).hasStatus(HttpStatus.CREATED);
    }

    private MvcTestResult suggestions(String player) {
        return mvc.get().uri("/api/me/friend-suggestions")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(player)).exchange();
    }

    private static String json(List<String> ids) {
        return ids.stream().map(id -> "\"" + id + "\"").collect(Collectors.joining(", ", "[", "]"));
    }
}
