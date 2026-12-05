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
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * End-to-end test of US-54 (#86): a player of a match invites a friend to a side; a pending
 * invitation holds a spot; accepting puts the friend on the side, declining frees the spot. A 5v5
 * side holds 10 players with its substitutes.
 */
@SpringBootTest
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
@Transactional
class MatchInvitationApiIntegrationTest {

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
    private String friend;

    @BeforeEach
    void createPlayers() {
        testPlayers = new TestPlayers(directory, tokens);
        testFriends = new TestFriends(jdbc);
        sideA = testPlayers.create(5);
        sideB = new ArrayList<>(testPlayers.create(5));
        creator = sideA.getFirst();
        friend = testPlayers.create("Ami");
        befriend(creator, friend);
    }

    @Test
    void aFriendInvitedJoinsTheSideOnceTheyAccept() {
        String match = createMatch(Instant.now().plus(2, ChronoUnit.DAYS));

        assertThat(invite(creator, match, friend, "B")).hasStatusOk();

        MvcTestResult mine = get(creator, "/api/me/matches");
        assertThat(mine).bodyJson().extractingPath("$[0].sideB.invited[0].id").isEqualTo(friend);
        assertThat(mine).bodyJson().extractingPath("$[0].canInvite").isEqualTo(true);
        assertThat(mine).bodyJson().extractingPath("$[0].maxPlayersPerSide").isEqualTo(10);

        MvcTestResult received = get(friend, "/api/me/match-invitations");
        assertThat(received).bodyJson().extractingPath("$[0].matchId").isEqualTo(match);
        assertThat(received).bodyJson().extractingPath("$[0].side").isEqualTo("B");

        MvcTestResult accepted = mvc.put().uri("/api/me/match-invitations/" + match)
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(friend))
                .exchange();
        assertThat(accepted).hasStatusOk();
        assertThat(accepted).bodyJson().extractingPath("$.sideB.playerIds.length()").isEqualTo(6);
        assertThat(get(friend, "/api/me/match-invitations")).bodyJson().extractingPath("$.length()").isEqualTo(0);
        assertThat(get(friend, "/api/me/matches")).bodyJson().extractingPath("$[0].mySide").isEqualTo("B");
    }

    @Test
    void aPendingInvitationHoldsASpot() {
        // Side A: 5 players and 4 more substitutes, one spot left.
        String match = createMatch(Instant.now().plus(2, ChronoUnit.DAYS), testPlayers.create(4));
        String other = testPlayers.create("Autre");
        befriend(creator, other);

        assertThat(invite(creator, match, friend, "A")).hasStatusOk();
        assertThat(invite(creator, match, other, "A")).hasStatus(HttpStatus.BAD_REQUEST);

        assertThat(mvc.delete().uri("/api/me/match-invitations/" + match)
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(friend))
                .exchange()).hasStatus(HttpStatus.NO_CONTENT);
        assertThat(invite(creator, match, other, "A")).hasStatusOk();
    }

    @Test
    void onlyFriendsAndOnlyByThePlayersOfTheMatch() {
        String match = createMatch(Instant.now().plus(2, ChronoUnit.DAYS));
        String stranger = testPlayers.create("Inconnu");
        String outsider = testPlayers.create("Dehors");
        befriend(outsider, stranger);

        assertThat(invite(creator, match, stranger, "A")).hasStatus(HttpStatus.BAD_REQUEST);
        // Not in the match: cannot invite even a friend.
        assertThat(invite(outsider, match, stranger, "A")).hasStatus(HttpStatus.BAD_REQUEST);
        // Already in the match.
        befriend(creator, sideB.getFirst());
        assertThat(invite(creator, match, sideB.getFirst(), "A")).hasStatus(HttpStatus.BAD_REQUEST);
        // A player of side B invites a friend of theirs.
        befriend(sideB.get(1), stranger);
        assertThat(invite(sideB.get(1), match, stranger, "B")).hasStatusOk();
    }

    @Test
    void aStrangerIsInvitedOnlyByTheirFullHandle() {
        String match = createMatch(Instant.now().plus(2, ChronoUnit.DAYS));
        String stranger = testPlayers.create("Inconnu");
        String handle = directory.findProfile(UUID.fromString(stranger)).orElseThrow().handle();

        // A name or a partial handle finds nobody: no list of every "Inconnu".
        assertThat(inviteByHandle(creator, match, "Inconnu", "A")).hasStatus(HttpStatus.BAD_REQUEST);
        assertThat(inviteByHandle(creator, match, handle.substring(0, handle.length() - 1), "A"))
                .hasStatus(HttpStatus.BAD_REQUEST);

        MvcTestResult invited = inviteByHandle(creator, match, handle.toLowerCase(), "A");
        assertThat(invited).hasStatusOk();
        assertThat(invited).bodyJson().extractingPath("$.playerId").isEqualTo(stranger);
        assertThat(get(stranger, "/api/me/match-invitations")).bodyJson()
                .extractingPath("$[0].matchId").isEqualTo(match);
        // Not in the match: cannot invite, handle or not.
        String outsider = testPlayers.create("Dehors");
        assertThat(inviteByHandle(outsider, match, handle, "A")).hasStatus(HttpStatus.BAD_REQUEST);
    }

    @Test
    void aPlayedMatchTakesNoInvitation() {
        String match = createMatch(Instant.now().minus(1, ChronoUnit.HOURS));

        assertThat(invite(creator, match, friend, "A")).hasStatus(HttpStatus.CONFLICT);
        assertThat(get(creator, "/api/me/matches")).bodyJson().extractingPath("$[0].canInvite").isEqualTo(false);
    }

    @Test
    void theInviterCanCancel() {
        String match = createMatch(Instant.now().plus(2, ChronoUnit.DAYS));
        invite(creator, match, friend, "A");

        assertThat(mvc.delete().uri("/api/matches/" + match + "/invitations/" + friend)
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(sideB.getFirst()))
                .exchange()).hasStatus(HttpStatus.BAD_REQUEST);
        assertThat(mvc.delete().uri("/api/matches/" + match + "/invitations/" + friend)
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(creator))
                .exchange()).hasStatus(HttpStatus.NO_CONTENT);
        assertThat(get(friend, "/api/me/match-invitations")).bodyJson().extractingPath("$.length()").isEqualTo(0);
    }

    private MvcTestResult invite(String by, String match, String playerId, String side) {
        return mvc.put().uri("/api/matches/" + match + "/invitations/" + playerId)
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(by))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"side\": \"" + side + "\"}")
                .exchange();
    }

    private MvcTestResult inviteByHandle(String by, String match, String handle, String side) {
        return mvc.post().uri("/api/matches/" + match + "/invitations")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(by))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"handle\": \"" + handle + "\", \"side\": \"" + side + "\"}")
                .exchange();
    }

    private MvcTestResult get(String playerId, String uri) {
        return mvc.get().uri(uri).header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(playerId)).exchange();
    }

    private void befriend(String a, String b) {
        assertThat(mvc.put().uri("/api/me/friends/" + b)
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(a)).exchange()).hasStatusOk();
        assertThat(mvc.put().uri("/api/me/friends/" + a)
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(b)).exchange()).hasStatusOk();
    }

    private String createMatch(Instant playedAt) {
        return createMatch(playedAt, List.of());
    }

    private String createMatch(Instant playedAt, List<String> moreOnA) {
        List<String> a = new ArrayList<>(sideA);
        a.addAll(moreOnA);
        testFriends.befriend(creator, a, sideB);
        MvcTestResult created = mvc.post().uri("/api/matches")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(creator))
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"sportCode": "FOOTBALL", "playedAt": "%s",
                         "sideA": {"playerIds": %s}, "sideB": {"playerIds": %s}}
                        """.formatted(playedAt, json(a), json(sideB)))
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
