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

import java.io.UnsupportedEncodingException;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * End-to-end test of a team's invitation link (US-08): a captain makes it, anyone sees the team
 * behind it, a logged-in player joins at once; a new link kills the old, and a captain can turn it
 * off.
 */
@SpringBootTest
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
@Transactional
class TeamInviteLinkApiIntegrationTest {

    @Autowired
    private MockMvcTester mvc;

    @Autowired
    private PlayerDirectory directory;

    @Autowired
    private TokenService tokens;

    private TestPlayers testPlayers;
    private String captain;
    private String newcomer;
    private String team;

    @BeforeEach
    void createTeam() throws Exception {
        testPlayers = new TestPlayers(directory, tokens);
        captain = testPlayers.create("Capitaine");
        newcomer = testPlayers.create("Zoé");
        MvcTestResult created = mvc.post().uri("/api/teams")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(captain))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"sportCode\": \"FOOTBALL\", \"name\": \"FC Boulot\", \"color\": \"BLUE\"}")
                .exchange();
        team = JsonPath.read(created.getResponse().getContentAsString(), "$.id");
    }

    @Test
    void aPlayerOpeningTheLinkSeesTheTeamThenJoinsAtOnce() throws Exception {
        // No link at first.
        assertThat(myTeams(captain)).bodyJson().extractingPath("$[0].inviteToken").isNull();

        MvcTestResult made = renew(captain);
        assertThat(made).hasStatusOk();
        String token = JsonPath.read(made.getResponse().getContentAsString(), "$.inviteToken");
        assertThat(token).hasSize(22).matches("[A-Za-z0-9_-]+");
        assertThat(myTeams(captain)).bodyJson().extractingPath("$[0].inviteToken").isEqualTo(token);

        // The page of the link opens without an account.
        MvcTestResult preview = mvc.get().uri("/api/public/team-links/" + token).exchange();
        assertThat(preview).hasStatusOk();
        assertThat(preview).bodyJson().extractingPath("$.name").isEqualTo("FC Boulot");
        assertThat(preview).bodyJson().extractingPath("$.color").isEqualTo("BLUE");
        assertThat(preview).bodyJson().extractingPath("$.captainName").isEqualTo("Capitaine");
        assertThat(preview).bodyJson().extractingPath("$.memberCount").isEqualTo(1);
        assertThat(preview).bodyJson().doesNotHavePath("$.members");

        // Joining needs an account.
        assertThat(mvc.post().uri("/api/team-links/" + token + "/join").exchange())
                .hasStatus(HttpStatus.UNAUTHORIZED);

        MvcTestResult joined = join(newcomer, token);
        assertThat(joined).hasStatusOk();
        assertThat(joined).bodyJson().extractingPath("$.myRole").isEqualTo("MEMBER");
        assertThat(joined).bodyJson().extractingPath("$.members.length()").isEqualTo(2);
        // A member never sees the link: only captains share it.
        assertThat(joined).bodyJson().extractingPath("$.inviteToken").isNull();

        // Joining again changes nothing; the link keeps working for others.
        assertThat(join(newcomer, token)).bodyJson().extractingPath("$.members.length()").isEqualTo(2);
        assertThat(join(testPlayers.create("Hugo"), token)).bodyJson()
                .extractingPath("$.members.length()").isEqualTo(3);
    }

    @Test
    void joiningByTheLinkUsesUpAPendingInvitation() {
        String token = token(renew(captain));
        assertThat(mvc.post().uri("/api/teams/" + team + "/invitations")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(captain))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"handle\": \"" + directory.findProfile(UUID.fromString(newcomer))
                        .orElseThrow().handle() + "\"}")
                .exchange()).hasStatusOk();

        join(newcomer, token);

        assertThat(myTeams(captain)).bodyJson().extractingPath("$[0].invited.length()").isEqualTo(0);
        assertThat(mvc.get().uri("/api/me/team-invitations")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(newcomer)).exchange())
                .bodyJson().extractingPath("$.length()").isEqualTo(0);
    }

    @Test
    void aNewLinkKillsTheOldOne() {
        String old = token(renew(captain));
        String fresh = token(renew(captain));

        assertThat(fresh).isNotEqualTo(old);
        assertThat(mvc.get().uri("/api/public/team-links/" + old).exchange()).hasStatus(HttpStatus.NOT_FOUND);
        assertThat(join(newcomer, old)).hasStatus(HttpStatus.NOT_FOUND);
        assertThat(join(newcomer, fresh)).hasStatusOk();
    }

    @Test
    void aCaptainTurnsTheLinkOff() {
        String token = token(renew(captain));

        assertThat(disable(captain)).hasStatus(HttpStatus.NO_CONTENT);

        assertThat(myTeams(captain)).bodyJson().extractingPath("$[0].inviteToken").isNull();
        assertThat(mvc.get().uri("/api/public/team-links/" + token).exchange()).hasStatus(HttpStatus.NOT_FOUND);
        assertThat(join(newcomer, token)).hasStatus(HttpStatus.NOT_FOUND);
        // Turning off a team without a link changes nothing.
        assertThat(disable(captain)).hasStatus(HttpStatus.NO_CONTENT);
    }

    @Test
    void onlyACaptainManagesTheLink() {
        String token = token(renew(captain));
        join(newcomer, token);

        assertThat(renew(newcomer)).hasStatus(HttpStatus.FORBIDDEN);
        assertThat(disable(newcomer)).hasStatus(HttpStatus.FORBIDDEN);
        assertThat(mvc.post().uri("/api/teams/00000000-0000-0000-0000-000000000001/invite-link")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(captain)).exchange())
                .hasStatus(HttpStatus.NOT_FOUND);
    }

    @Test
    void anUnknownLinkLeadsNowhere() {
        assertThat(mvc.get().uri("/api/public/team-links/nope").exchange()).hasStatus(HttpStatus.NOT_FOUND);
        assertThat(join(newcomer, "nope")).hasStatus(HttpStatus.NOT_FOUND);
    }

    private MvcTestResult renew(String by) {
        return mvc.post().uri("/api/teams/" + team + "/invite-link")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(by)).exchange();
    }

    private MvcTestResult disable(String by) {
        return mvc.delete().uri("/api/teams/" + team + "/invite-link")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(by)).exchange();
    }

    private MvcTestResult join(String playerId, String token) {
        return mvc.post().uri("/api/team-links/" + token + "/join")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(playerId)).exchange();
    }

    private MvcTestResult myTeams(String playerId) {
        return mvc.get().uri("/api/me/teams")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(playerId)).exchange();
    }

    private static String token(MvcTestResult result) {
        try {
            return JsonPath.read(result.getResponse().getContentAsString(), "$.inviteToken");
        } catch (UnsupportedEncodingException e) {
            throw new IllegalStateException(e);
        }
    }
}
