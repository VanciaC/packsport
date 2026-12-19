package com.packsport.notification;

import com.jayway.jsonpath.JsonPath;
import com.packsport.TestFriends;
import com.packsport.TestPlayers;
import com.packsport.TestcontainersConfiguration;
import com.packsport.account.internal.service.TokenService;
import com.packsport.friend.FriendNotice;
import com.packsport.friend.internal.service.FriendService;
import com.packsport.match.MatchNotice;
import com.packsport.player.PlayerDirectory;
import com.packsport.team.TeamNotice;
import com.packsport.team.internal.service.CreateTeam;
import com.packsport.team.internal.service.TeamService;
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
import org.springframework.test.context.event.ApplicationEvents;
import org.springframework.test.context.event.RecordApplicationEvents;
import org.springframework.test.web.servlet.assertj.MockMvcTester;
import org.springframework.test.web.servlet.assertj.MvcTestResult;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * #382: the actions that "Du nouveau !" shows publish a notice, to the right people, and only
 * when something changed. The test is rolled back, so the notices are never heard (they wait for a
 * commit): {@link RecordApplicationEvents} sees them as they are published.
 */
@SpringBootTest
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
@Transactional
@RecordApplicationEvents
class NoticePublicationIntegrationTest {

    @Autowired
    private ApplicationEvents events;

    @Autowired
    private MockMvcTester mvc;

    @Autowired
    private PlayerDirectory directory;

    @Autowired
    private TokenService tokens;

    @Autowired
    private JdbcTemplate jdbc;

    @Autowired
    private FriendService friends;

    @Autowired
    private TeamService teams;

    private TestPlayers testPlayers;

    @BeforeEach
    void setUp() {
        testPlayers = new TestPlayers(directory, tokens);
    }

    @Test
    void aFriendRequestAndItsAcceptance() {
        UUID lea = id(testPlayers.create("Lea"));
        UUID hugo = id(testPlayers.create("Hugo"));

        friends.request(lea, hugo);
        friends.request(lea, hugo);
        friends.request(hugo, lea);

        assertThat(events.stream(FriendNotice.class)).as("asking twice tells once").containsExactly(
                new FriendNotice.Requested(lea, hugo), new FriendNotice.Accepted(hugo, lea));
    }

    @Test
    void aTeamInvitationOnceAndAChallengeToTheOtherTeamsMembers() {
        UUID captain = id(testPlayers.create("Captain"));
        UUID friend = id(testPlayers.create("Friend"));
        new TestFriends(jdbc).befriend(captain, List.of(friend));
        UUID team = teams.create(new CreateTeam("FOOTBALL", "Les Bleus", null, captain)).getId();

        teams.invite(team, captain, friend);
        teams.invite(team, captain, friend);

        assertThat(events.stream(TeamNotice.class)).containsExactly(new TeamNotice.Invited(team, "Les Bleus", friend));
    }

    @Test
    void aMatchInvitesWhoIsNotAFriendAndItsSheetTellsTheManagersAndPlayers() throws Exception {
        String creator = testPlayers.create("Organiser");
        List<String> sideA = new ArrayList<>(testPlayers.create(4));
        sideA.add(creator);
        List<String> sideB = testPlayers.create(5);
        String referent = sideB.get(0);
        String bob = sideB.get(1);
        String stranger = sideB.get(4);
        new TestFriends(jdbc).befriend(creator, sideA, sideB.subList(0, 4));
        MvcTestResult created = mvc.post().uri("/api/matches")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(creator))
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"sportCode": "FOOTBALL", "playedAt": "2026-11-26T19:00:00Z",
                         "sideA": {"playerIds": %s}, "sideB": {"playerIds": %s, "referentId": "%s"}}
                        """.formatted(json(sideA), json(sideB), referent))
                .exchange();
        assertThat(created).hasStatus(HttpStatus.CREATED);
        UUID match = UUID.fromString(JsonPath.read(created.getResponse().getContentAsString(), "$.id"));
        assertThat(events.stream(MatchNotice.class).toList()).as("only who is not a friend is invited")
                .hasSize(2)
                .first().isEqualTo(new MatchNotice.Invited(match, id(creator), id(stranger)));
        // The friends are put in at once: they are told they were, the creator is not.
        MatchNotice.Added added = events.stream(MatchNotice.Added.class).findFirst().orElseThrow();
        assertThat(added.addedBy()).isEqualTo(id(creator));
        assertThat(added.played()).as("recorded after it was played").isTrue();
        assertThat(added.recipientIds()).containsExactlyInAnyOrderElementsOf(
                java.util.stream.Stream.concat(sideA.subList(0, 4).stream(), sideB.subList(0, 4).stream())
                        .map(UUID::fromString).toList());
        assertThat(accept(stranger, match)).hasStatusOk();

        put(creator, "/api/matches/" + match + "/score", "{\"periods\": [{\"sideA\": 3, \"sideB\": 2}]}");
        put(bob, "/api/matches/" + match + "/my-stats", "{\"stats\": {\"GOALS\": 2}}");
        post(referent, "/api/matches/" + match + "/stat-requests", "{\"playerIds\": [\"" + sideB.get(2) + "\"]}");
        put(referent, "/api/matches/" + match + "/players/" + bob + "/stats", "{\"stats\": {\"GOALS\": 1}}");

        assertThat(events.stream(MatchNotice.class).skip(2)).containsExactly(
                new MatchNotice.StatsDeclared(match, id(bob), List.of(id(referent))),
                new MatchNotice.StatsAsked(match, id(sideB.get(2))),
                new MatchNotice.StatsCorrected(match, id(bob)));
    }

    @Test
    void statsEnteredAsDeclaredAreNoCorrection() throws Exception {
        String creator = testPlayers.create("Organiser");
        List<String> sideA = new ArrayList<>(testPlayers.create(4));
        sideA.add(creator);
        List<String> sideB = testPlayers.create(5);
        new TestFriends(jdbc).befriend(creator, sideA, sideB);
        MvcTestResult created = mvc.post().uri("/api/matches")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(creator))
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"sportCode": "FOOTBALL", "playedAt": "2026-11-26T19:00:00Z",
                         "sideA": {"playerIds": %s}, "sideB": {"playerIds": %s}}
                        """.formatted(json(sideA), json(sideB)))
                .exchange();
        String match = JsonPath.read(created.getResponse().getContentAsString(), "$.id");
        String bob = sideB.get(1);
        put(creator, "/api/matches/" + match + "/score", "{\"periods\": [{\"sideA\": 3, \"sideB\": 2}]}");
        put(bob, "/api/matches/" + match + "/my-stats", "{\"stats\": {\"GOALS\": 1}}");

        assertThat(events.stream(MatchNotice.StatsDeclared.class).toList()).as("side B without referent: the creator")
                .containsExactly(new MatchNotice.StatsDeclared(UUID.fromString(match), id(bob), List.of(id(creator))));

        assertThat(mvc.post().uri("/api/matches/" + match + "/players/" + bob + "/stats/declaration/acceptance")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(creator)).exchange()).hasStatusOk();

        assertThat(events.stream(MatchNotice.StatsCorrected.class)).isEmpty();
    }

    private MvcTestResult accept(String player, UUID match) {
        return mvc.put().uri("/api/me/match-invitations/" + match)
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(player)).exchange();
    }

    private void put(String player, String uri, String body) {
        assertThat(mvc.put().uri(uri).header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(player))
                .contentType(MediaType.APPLICATION_JSON).content(body).exchange()).hasStatusOk();
    }

    private void post(String player, String uri, String body) {
        assertThat(mvc.post().uri(uri).header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(player))
                .contentType(MediaType.APPLICATION_JSON).content(body).exchange()).hasStatusOk();
    }

    private static UUID id(String playerId) {
        return UUID.fromString(playerId);
    }

    private static String json(List<String> ids) {
        return ids.stream().map(id -> "\"" + id + "\"").collect(Collectors.joining(", ", "[", "]"));
    }
}
