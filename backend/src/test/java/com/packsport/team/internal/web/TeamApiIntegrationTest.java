package com.packsport.team.internal.web;

import com.packsport.TestPlayers;
import com.packsport.TestcontainersConfiguration;
import com.packsport.account.internal.service.TokenService;
import com.packsport.player.PlayerDirectory;
import com.packsport.team.internal.model.Team;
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
 * End-to-end test of the team API: full context, real Postgres. The logged-in player
 * creates the team. Each test is rolled back.
 */
@SpringBootTest
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
@Transactional
class TeamApiIntegrationTest {

    @Autowired
    private MockMvcTester mvc;

    @Autowired
    private PlayerDirectory playerDirectory;

    @Autowired
    private TokenService tokens;

    private TestPlayers testPlayers;
    private String captain;

    @BeforeEach
    void setUp() {
        testPlayers = new TestPlayers(playerDirectory, tokens);
        captain = testPlayers.create("Captain");
    }

    @Test
    void createsATeamWhoseCreatorIsCaptain() {
        MvcTestResult created = createTeam(captain, """
                {"sportCode": "FOOTBALL", "name": "Les Bleus du mercredi", "color": "BLUE"}
                """);

        assertThat(created).hasStatus(HttpStatus.CREATED);
        String location = created.getResponse().getHeader("Location");
        assertThat(location).isNotNull();

        MvcTestResult fetched = mvc.get().uri(location)
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(captain)).exchange();
        assertThat(fetched).hasStatusOk();
        assertThat(fetched).bodyJson().extractingPath("$.name").isEqualTo("Les Bleus du mercredi");
        assertThat(fetched).bodyJson().extractingPath("$.sportCode").isEqualTo("FOOTBALL");
        assertThat(fetched).bodyJson().extractingPath("$.color").isEqualTo("BLUE");
        assertThat(fetched).bodyJson().extractingPath("$.createdBy").isEqualTo(captain);
        assertThat(fetched).bodyJson().extractingPath("$.members.length()").isEqualTo(1);
        assertThat(fetched).bodyJson().extractingPath("$.members[0].playerId").isEqualTo(captain);
        assertThat(fetched).bodyJson().extractingPath("$.members[0].role").isEqualTo("CAPTAIN");
    }

    @Test
    void colourIsOptional() {
        MvcTestResult created = createTeam(captain, "{\"sportCode\": \"FOOTBALL\", \"name\": \"FC Boulot\"}");

        assertThat(created).hasStatus(HttpStatus.CREATED);
        assertThat(created).bodyJson().extractingPath("$.color").isNull();
    }

    @Test
    void rejectsColourOutsideThePalette() {
        assertThat(createTeam(captain, "{\"sportCode\": \"FOOTBALL\", \"name\": \"FC Boulot\", \"color\": \"#FF00FF\"}"))
                .hasStatus(HttpStatus.BAD_REQUEST);
    }

    @Test
    void nameIsRequired() {
        assertThat(createTeam(captain, "{\"sportCode\": \"FOOTBALL\", \"name\": \"  \"}"))
                .hasStatus(HttpStatus.BAD_REQUEST)
                .hasContentType(MediaType.APPLICATION_PROBLEM_JSON);
    }

    @Test
    void rejectsTooLongName() {
        assertThat(createTeam(captain, "{\"sportCode\": \"FOOTBALL\", \"name\": \"" + "x".repeat(Team.NAME_MAX_LENGTH + 1) + "\"}"))
                .hasStatus(HttpStatus.BAD_REQUEST);
    }

    @Test
    void requiresALoggedInPlayer() {
        assertThat(mvc.post().uri("/api/teams")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"sportCode\": \"FOOTBALL\", \"name\": \"FC Boulot\"}")
                .exchange())
                .hasStatus(HttpStatus.UNAUTHORIZED);
    }

    @Test
    void rejectsTokenOfAnUnknownPlayer() {
        String unknown = UUID.randomUUID().toString();

        MvcTestResult result = createTeam(unknown, "{\"sportCode\": \"FOOTBALL\", \"name\": \"FC Boulot\"}");

        assertThat(result).hasStatus(HttpStatus.BAD_REQUEST);
        assertThat(result).bodyJson().extractingPath("$.detail").asString().contains("Unknown player: " + unknown);
    }

    @Test
    void guestCannotCreateATeam() {
        String guest = playerDirectory.registerGuest("Karim").toString();

        MvcTestResult result = createTeam(guest, "{\"sportCode\": \"FOOTBALL\", \"name\": \"FC Boulot\"}");

        assertThat(result).hasStatus(HttpStatus.BAD_REQUEST);
        assertThat(result).bodyJson().extractingPath("$.detail").asString().contains("guest cannot create a team");
    }

    @Test
    void rejectsUnknownSport() {
        MvcTestResult result = createTeam(captain, "{\"sportCode\": \"CURLING\", \"name\": \"FC Boulot\"}");

        assertThat(result).hasStatus(HttpStatus.BAD_REQUEST);
        assertThat(result).bodyJson().extractingPath("$.detail").asString().contains("CURLING");
    }

    @Test
    void sameNameIsAllowedForTwoTeams() {
        // Team names are not unique: many groups call themselves "FC Boulot".
        String body = "{\"sportCode\": \"FOOTBALL\", \"name\": \"FC Boulot\"}";

        assertThat(createTeam(captain, body)).hasStatus(HttpStatus.CREATED);
        assertThat(createTeam(testPlayers.create("Other captain"), body)).hasStatus(HttpStatus.CREATED);
    }

    @Test
    void unknownTeamIsNotFound() {
        assertThat(mvc.get().uri("/api/teams/" + UUID.randomUUID())
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(captain)).exchange())
                .hasStatus(HttpStatus.NOT_FOUND);
    }

    private MvcTestResult createTeam(String asPlayer, String body) {
        return mvc.post().uri("/api/teams")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(asPlayer))
                .contentType(MediaType.APPLICATION_JSON)
                .content(body)
                .exchange();
    }
}
