package com.packsport.team.internal.web;

import com.jayway.jsonpath.JsonPath;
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
import org.springframework.test.web.servlet.assertj.MockMvcTester;
import org.springframework.test.web.servlet.assertj.MvcTestResult;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * End-to-end test of team invitations (#86): a captain invites a friend, who accepts and joins as
 * a member, or declines. Only friends, only by a captain.
 */
@SpringBootTest
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
@Transactional
class TeamInvitationApiIntegrationTest {

    @Autowired
    private MockMvcTester mvc;

    @Autowired
    private PlayerDirectory directory;

    @Autowired
    private TokenService tokens;

    private TestPlayers testPlayers;
    private String captain;
    private String friend;
    private String stranger;
    private String team;

    @BeforeEach
    void createTeam() throws Exception {
        testPlayers = new TestPlayers(directory, tokens);
        captain = testPlayers.create("Capitaine");
        friend = testPlayers.create("Zoé");
        stranger = testPlayers.create("Inconnu");
        befriend(captain, friend);
        MvcTestResult created = mvc.post().uri("/api/teams")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(captain))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"sportCode\": \"FOOTBALL\", \"name\": \"FC Boulot\"}")
                .exchange();
        team = JsonPath.read(created.getResponse().getContentAsString(), "$.id");
    }

    @Test
    void aPlayerBelongsToSeveralTeamsAtOnce() throws Exception {
        // US-09: Zoé leads her Wednesday team and joins the captain's work team on top of it.
        MvcTestResult own = mvc.post().uri("/api/teams")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(friend))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"sportCode\": \"FOOTBALL\", \"name\": \"Les Bleus du mercredi\"}")
                .exchange();
        assertThat(own).hasStatus(HttpStatus.CREATED);

        invite(captain, friend);
        assertThat(mvc.put().uri("/api/me/team-invitations/" + team)
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(friend)).exchange()).hasStatusOk();

        MvcTestResult teams = get(friend, "/api/me/teams");
        assertThat(teams).bodyJson().extractingPath("$.length()").isEqualTo(2);
        assertThat(teams).bodyJson().extractingPath("$[*].name").asArray()
                .containsExactlyInAnyOrder("Les Bleus du mercredi", "FC Boulot");
        assertThat(teams).bodyJson().extractingPath("$[*].myRole").asArray()
                .containsExactlyInAnyOrder("CAPTAIN", "MEMBER");
    }

    @Test
    void aFriendInvitedJoinsOnceTheyAccept() {
        MvcTestResult invited = invite(captain, friend);
        assertThat(invited).hasStatusOk();
        assertThat(invited).bodyJson().extractingPath("$.invited[0].playerId").isEqualTo(friend);
        assertThat(invited).bodyJson().extractingPath("$.members.length()").isEqualTo(1);
        // Inviting twice changes nothing.
        assertThat(invite(captain, friend)).bodyJson().extractingPath("$.invited.length()").isEqualTo(1);

        MvcTestResult received = get(friend, "/api/me/team-invitations");
        assertThat(received).bodyJson().extractingPath("$[0].teamName").isEqualTo("FC Boulot");
        assertThat(received).bodyJson().extractingPath("$[0].invitedByName").isEqualTo("Capitaine");

        MvcTestResult accepted = mvc.put().uri("/api/me/team-invitations/" + team)
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(friend))
                .exchange();
        assertThat(accepted).hasStatusOk();
        assertThat(accepted).bodyJson().extractingPath("$.myRole").isEqualTo("MEMBER");
        assertThat(accepted).bodyJson().extractingPath("$.members.length()").isEqualTo(2);

        assertThat(get(friend, "/api/me/team-invitations")).bodyJson().extractingPath("$.length()").isEqualTo(0);
        MvcTestResult friendsTeams = get(friend, "/api/me/teams");
        assertThat(friendsTeams).bodyJson().extractingPath("$[0].name").isEqualTo("FC Boulot");
        assertThat(friendsTeams).bodyJson().extractingPath("$[0].members[0].displayName").isEqualTo("Capitaine");
        assertThat(friendsTeams).bodyJson().extractingPath("$[0].members[0].role").isEqualTo("CAPTAIN");
        // A member does not see the pending invitations.
        assertThat(friendsTeams).bodyJson().extractingPath("$[0].invited.length()").isEqualTo(0);
        // Already in: no new invitation.
        assertThat(invite(captain, friend)).hasStatus(HttpStatus.BAD_REQUEST);
    }

    @Test
    void declinedOrCancelledTheInvitationIsGone() {
        invite(captain, friend);
        assertThat(mvc.delete().uri("/api/me/team-invitations/" + team)
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(friend))
                .exchange()).hasStatus(HttpStatus.NO_CONTENT);
        assertThat(get(captain, "/api/me/teams")).bodyJson().extractingPath("$[0].invited.length()").isEqualTo(0);

        invite(captain, friend);
        assertThat(mvc.delete().uri("/api/teams/" + team + "/invitations/" + friend)
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(captain))
                .exchange()).hasStatus(HttpStatus.NO_CONTENT);
        assertThat(get(friend, "/api/me/team-invitations")).bodyJson().extractingPath("$.length()").isEqualTo(0);

        assertThat(mvc.put().uri("/api/me/team-invitations/" + team)
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(friend))
                .exchange()).hasStatus(HttpStatus.NOT_FOUND);
    }

    @Test
    void onlyAFriendOfACaptainCanBeInvited() {
        assertThat(invite(captain, stranger)).hasStatus(HttpStatus.BAD_REQUEST);
        // A pending request is not a friendship yet.
        mvc.put().uri("/api/me/friends/" + stranger)
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(captain)).exchange();
        assertThat(invite(captain, stranger)).hasStatus(HttpStatus.BAD_REQUEST);

        befriend(friend, stranger);
        // Zoé is not a captain of the team.
        assertThat(invite(friend, stranger)).hasStatus(HttpStatus.FORBIDDEN);
        assertThat(mvc.put().uri("/api/teams/00000000-0000-0000-0000-000000000001/invitations/" + friend)
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(captain))
                .exchange()).hasStatus(HttpStatus.NOT_FOUND);
    }

    @Test
    void aStrangerIsInvitedOnlyByTheirFullHandle() {
        String handle = directory.findProfile(UUID.fromString(stranger)).orElseThrow().handle();

        // A name or a partial handle finds nobody: no list of every "Inconnu".
        assertThat(inviteByHandle(captain, "Inconnu")).hasStatus(HttpStatus.BAD_REQUEST);
        assertThat(inviteByHandle(captain, handle.substring(0, handle.length() - 1)))
                .hasStatus(HttpStatus.BAD_REQUEST);

        MvcTestResult invited = inviteByHandle(captain, " " + handle.toLowerCase() + " ");
        assertThat(invited).hasStatusOk();
        assertThat(invited).bodyJson().extractingPath("$.invited[0].playerId").isEqualTo(stranger);
        assertThat(get(stranger, "/api/me/team-invitations")).bodyJson()
                .extractingPath("$[0].teamName").isEqualTo("FC Boulot");
        // Only a captain invites.
        assertThat(inviteByHandle(friend, handle)).hasStatus(HttpStatus.FORBIDDEN);
    }

    @Test
    void aCaptainAddsAGuestByNameThenCanRemoveThem() throws Exception {
        MvcTestResult added = addGuest(captain, "Tonton");
        assertThat(added).hasStatusOk();
        assertThat(added).bodyJson().extractingPath("$.members.length()").isEqualTo(2);
        assertThat(added).bodyJson().extractingPath("$.members[1].displayName").isEqualTo("Tonton");
        assertThat(added).bodyJson().extractingPath("$.members[1].guest").isEqualTo(true);
        assertThat(added).bodyJson().extractingPath("$.members[1].role").isEqualTo("MEMBER");
        assertThat(added).bodyJson().extractingPath("$.members[0].guest").isEqualTo(false);
        String guest = JsonPath.read(added.getResponse().getContentAsString(), "$.members[1].playerId");

        // No invitation for a guest: they have no app to answer it.
        assertThat(get(captain, "/api/me/teams")).bodyJson().extractingPath("$[0].invited.length()").isEqualTo(0);
        assertThat(addGuest(captain, "  ")).hasStatus(HttpStatus.BAD_REQUEST);
        assertThat(addGuest(friend, "Tata")).hasStatus(HttpStatus.FORBIDDEN);

        // A captain cannot be removed: the team keeps one.
        assertThat(removeMember(captain, captain)).hasStatus(HttpStatus.BAD_REQUEST);
        assertThat(removeMember(friend, guest)).hasStatus(HttpStatus.FORBIDDEN);
        assertThat(removeMember(captain, guest)).hasStatus(HttpStatus.NO_CONTENT);
        assertThat(get(captain, "/api/me/teams")).bodyJson().extractingPath("$[0].members.length()").isEqualTo(1);
        assertThat(removeMember(captain, guest)).hasStatus(HttpStatus.NOT_FOUND);
        // The guest is still a player: their past matches keep them.
        assertThat(directory.findProfile(UUID.fromString(guest))).isPresent();
    }

    private MvcTestResult inviteByHandle(String by, String handle) {
        return mvc.post().uri("/api/teams/" + team + "/invitations")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(by))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"handle\": \"" + handle + "\"}")
                .exchange();
    }

    private MvcTestResult addGuest(String by, String name) {
        return mvc.post().uri("/api/teams/" + team + "/guests")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(by))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"name\": \"" + name + "\"}")
                .exchange();
    }

    private MvcTestResult removeMember(String by, String playerId) {
        return mvc.delete().uri("/api/teams/" + team + "/members/" + playerId)
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(by))
                .exchange();
    }

    private MvcTestResult invite(String by, String playerId) {
        return mvc.put().uri("/api/teams/" + team + "/invitations/" + playerId)
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(by))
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
}
