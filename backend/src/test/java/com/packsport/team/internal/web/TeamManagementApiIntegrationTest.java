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
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.assertj.MockMvcTester;
import org.springframework.test.web.servlet.assertj.MvcTestResult;
import org.springframework.transaction.annotation.Transactional;

import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * End-to-end test of a team's settings and page (US-07, US-10, US-11, #175): name and colour,
 * crest, managers and armband, leaving, deletion, and the stats only members see.
 */
@SpringBootTest
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
@Transactional
class TeamManagementApiIntegrationTest {

    @Autowired
    private MockMvcTester mvc;

    @Autowired
    private PlayerDirectory directory;

    @Autowired
    private TokenService tokens;

    private TestPlayers testPlayers;
    private String captain;
    private String member;
    private String stranger;
    private String team;

    @BeforeEach
    void createTeamWithAMember() throws Exception {
        testPlayers = new TestPlayers(directory, tokens);
        captain = testPlayers.create("Capitaine");
        member = testPlayers.create("Zoé");
        stranger = testPlayers.create("Inconnu");
        befriend(captain, member);
        MvcTestResult created = mvc.post().uri("/api/teams")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(captain))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"sportCode\": \"FOOTBALL\", \"name\": \"FC Boulot\"}")
                .exchange();
        team = JsonPath.read(created.getResponse().getContentAsString(), "$.id");
        assertThat(mvc.put().uri("/api/teams/" + team + "/invitations/" + member)
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(captain)).exchange()).hasStatusOk();
        assertThat(mvc.put().uri("/api/me/team-invitations/" + team)
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(member)).exchange()).hasStatusOk();
    }

    @Test
    void aCaptainRenamesTheTeamAndPicksItsColourTheTagStays() {
        String tag = handle(captain).split("#")[1];

        MvcTestResult updated = update(captain, "{\"name\": \"Les Collègues\", \"color\": \"PURPLE\"}");

        assertThat(updated).hasStatusOk();
        assertThat(updated).bodyJson().extractingPath("$.name").isEqualTo("Les Collègues");
        assertThat(updated).bodyJson().extractingPath("$.handle").isEqualTo("Les Collègues#" + tag);
        assertThat(updated).bodyJson().extractingPath("$.color").isEqualTo("PURPLE");
        assertThat(update(captain, "{\"name\": \"Les Collègues\", \"color\": null}"))
                .bodyJson().extractingPath("$.color").isNull();
    }

    @Test
    void onlyACaptainChangesTheTeam() {
        assertThat(update(member, "{\"name\": \"Pirates\"}")).hasStatus(HttpStatus.FORBIDDEN);
        assertThat(update(captain, "{\"name\": \"  \"}")).hasStatus(HttpStatus.BAD_REQUEST);
    }

    @Test
    void aCaptainSetsAndRemovesTheCrest() throws Exception {
        MvcTestResult uploaded = mvc.put().uri("/api/teams/" + team + "/crest").multipart()
                .file(new MockMultipartFile("file", "crest.png", "image/png", png(300, 200)))
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(captain))
                .exchange();

        assertThat(uploaded).hasStatusOk();
        String url = JsonPath.read(uploaded.getResponse().getContentAsString(), "$.crestUrl");
        assertThat(url).startsWith("/api/images/");
        assertThat(mvc.get().uri(url).exchange()).hasStatusOk();
        assertThat(get(member, "/api/me/teams")).bodyJson().extractingPath("$[0].crestUrl").isEqualTo(url);

        MvcTestResult removed = mvc.delete().uri("/api/teams/" + team + "/crest")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(captain)).exchange();
        assertThat(removed).bodyJson().extractingPath("$.crestUrl").isNull();
        assertThat(mvc.get().uri(url).exchange()).hasStatus(HttpStatus.NOT_FOUND);
    }

    @Test
    void aMemberCannotSetTheCrest() throws Exception {
        assertThat(mvc.put().uri("/api/teams/" + team + "/crest").multipart()
                .file(new MockMultipartFile("file", "crest.png", "image/png", png(100, 100)))
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(member))
                .exchange()).hasStatus(HttpStatus.FORBIDDEN);
    }

    @Test
    void aManagerRunsTheTeamButOnlyTheCaptainNamesManagers() throws Exception {
        assertThat(update(member, "{\"name\": \"Pirates\"}")).hasStatus(HttpStatus.FORBIDDEN);

        MvcTestResult named = role(captain, member, "MANAGER");

        assertThat(named).hasStatusOk();
        List<String> managers = JsonPath.read(named.getResponse().getContentAsString(),
                "$.members[?(@.role == 'MANAGER')].playerId");
        assertThat(managers).containsExactly(member);
        // A manager changes the team, sees the invitations, but names no one and deletes nothing.
        assertThat(update(member, "{\"name\": \"Pirates\"}")).hasStatusOk();
        assertThat(get(member, "/api/me/teams")).bodyJson().extractingPath("$[0].myRole").isEqualTo("MANAGER");
        assertThat(role(member, member, "MEMBER")).hasStatus(HttpStatus.FORBIDDEN);
        assertThat(mvc.delete().uri("/api/teams/" + team)
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(member)).exchange())
                .hasStatus(HttpStatus.FORBIDDEN);
        assertThat(role(captain, member, "MEMBER")).hasStatusOk();
    }

    @Test
    void thereIsOneCaptainWhoHandsTheArmbandOverBeforeLeaving() {
        assertThat(role(captain, member, "CAPTAIN")).hasStatus(HttpStatus.BAD_REQUEST);
        assertThat(leave(captain)).hasStatus(HttpStatus.CONFLICT);
        assertThat(handOver(member, captain)).hasStatus(HttpStatus.FORBIDDEN);

        MvcTestResult handed = handOver(captain, member);

        assertThat(handed).hasStatusOk();
        assertThat(get(member, "/api/me/teams")).bodyJson().extractingPath("$[0].myRole").isEqualTo("CAPTAIN");
        assertThat(get(captain, "/api/me/teams")).bodyJson().extractingPath("$[0].myRole").isEqualTo("MANAGER");
        assertThat(leave(captain)).hasStatus(HttpStatus.NO_CONTENT);
    }

    @Test
    void aGuestIsNeitherManagerNorCaptain() throws Exception {
        MvcTestResult added = mvc.post().uri("/api/teams/" + team + "/guests")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(captain))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"name\": \"Karim\"}")
                .exchange();
        List<String> guests = JsonPath.read(added.getResponse().getContentAsString(),
                "$.members[?(@.guest == true)].playerId");
        String guest = guests.getFirst();

        assertThat(role(captain, guest, "MANAGER")).hasStatus(HttpStatus.BAD_REQUEST);
        assertThat(handOver(captain, guest)).hasStatus(HttpStatus.BAD_REQUEST);
    }

    @Test
    void aMemberLeavesTheTeam() {
        assertThat(leave(member)).hasStatus(HttpStatus.NO_CONTENT);
        assertThat(get(member, "/api/me/teams")).bodyJson().extractingPath("$.length()").isEqualTo(0);
        assertThat(leave(member)).hasStatus(HttpStatus.NOT_FOUND);
    }

    @Test
    void aCaptainDeletesTheTeam() {
        assertThat(mvc.delete().uri("/api/teams/" + team)
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(member)).exchange())
                .hasStatus(HttpStatus.FORBIDDEN);

        assertThat(mvc.delete().uri("/api/teams/" + team)
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(captain)).exchange())
                .hasStatus(HttpStatus.NO_CONTENT);
        assertThat(get(captain, "/api/teams/" + team)).hasStatus(HttpStatus.NOT_FOUND);
        assertThat(get(member, "/api/me/teams")).bodyJson().extractingPath("$.length()").isEqualTo(0);
    }

    @Test
    void onlyMembersSeeTheTeamsStats() {
        MvcTestResult stats = get(member, "/api/teams/" + team + "/stats");

        assertThat(stats).hasStatusOk();
        assertThat(stats).bodyJson().extractingPath("$.wins").isEqualTo(0);
        assertThat(stats).bodyJson().extractingPath("$.form.length()").isEqualTo(0);
        assertThat(get(stranger, "/api/teams/" + team + "/stats")).hasStatus(HttpStatus.FORBIDDEN);
    }

    private String handle(String playerId) {
        try {
            return JsonPath.read(get(playerId, "/api/me/teams").getResponse().getContentAsString(), "$[0].handle");
        } catch (java.io.UnsupportedEncodingException ex) {
            throw new IllegalStateException(ex);
        }
    }

    private MvcTestResult update(String by, String body) {
        return mvc.put().uri("/api/teams/" + team)
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(by))
                .contentType(MediaType.APPLICATION_JSON)
                .content(body)
                .exchange();
    }

    private MvcTestResult role(String by, String playerId, String role) {
        return mvc.put().uri("/api/teams/" + team + "/members/" + playerId + "/role")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(by))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"role\": \"" + role + "\"}")
                .exchange();
    }

    private MvcTestResult handOver(String by, String playerId) {
        return mvc.put().uri("/api/teams/" + team + "/captain")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(by))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"playerId\": \"" + playerId + "\"}")
                .exchange();
    }

    private MvcTestResult leave(String playerId) {
        return mvc.delete().uri("/api/me/teams/" + team)
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(playerId)).exchange();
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

    private static byte[] png(int width, int height) throws IOException {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        ImageIO.write(new BufferedImage(width, height, BufferedImage.TYPE_INT_RGB), "png", out);
        return out.toByteArray();
    }
}
