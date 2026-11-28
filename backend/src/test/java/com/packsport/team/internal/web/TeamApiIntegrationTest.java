package com.packsport.team.internal.web;

import com.packsport.TestcontainersConfiguration;
import com.packsport.player.PlayerDirectory;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.assertj.MockMvcTester;
import org.springframework.test.web.servlet.assertj.MvcTestResult;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * End-to-end test of the team API: full context, real Postgres, players created
 * through the player API. Each test is rolled back.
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

    @Test
    void createsATeamWhoseCreatorIsCaptain() {
        String creator = createPlayer();

        MvcTestResult created = createTeam("""
                {"sportCode": "FOOTBALL", "name": "Les Bleus du mercredi", "color": "BLUE", "createdBy": "%s"}
                """.formatted(creator));

        assertThat(created).hasStatus(HttpStatus.CREATED);
        String location = created.getResponse().getHeader("Location");
        assertThat(location).isNotNull();

        MvcTestResult fetched = mvc.get().uri(location).exchange();
        assertThat(fetched).hasStatusOk();
        assertThat(fetched).bodyJson().extractingPath("$.name").isEqualTo("Les Bleus du mercredi");
        assertThat(fetched).bodyJson().extractingPath("$.sportCode").isEqualTo("FOOTBALL");
        assertThat(fetched).bodyJson().extractingPath("$.color").isEqualTo("BLUE");
        assertThat(fetched).bodyJson().extractingPath("$.createdBy").isEqualTo(creator);
        assertThat(fetched).bodyJson().extractingPath("$.members.length()").isEqualTo(1);
        assertThat(fetched).bodyJson().extractingPath("$.members[0].playerId").isEqualTo(creator);
        assertThat(fetched).bodyJson().extractingPath("$.members[0].role").isEqualTo("CAPTAIN");
    }

    @Test
    void colourIsOptional() {
        MvcTestResult created = createTeam("""
                {"sportCode": "FOOTBALL", "name": "FC Boulot", "createdBy": "%s"}
                """.formatted(createPlayer()));

        assertThat(created).hasStatus(HttpStatus.CREATED);
        assertThat(created).bodyJson().extractingPath("$.color").isNull();
    }

    @Test
    void rejectsColourOutsideThePalette() {
        MvcTestResult result = createTeam("""
                {"sportCode": "FOOTBALL", "name": "FC Boulot", "color": "#FF00FF", "createdBy": "%s"}
                """.formatted(createPlayer()));

        assertThat(result).hasStatus(HttpStatus.BAD_REQUEST);
    }

    @Test
    void nameIsRequired() {
        MvcTestResult result = createTeam("""
                {"sportCode": "FOOTBALL", "name": "  ", "createdBy": "%s"}
                """.formatted(createPlayer()));

        assertThat(result).hasStatus(HttpStatus.BAD_REQUEST)
                .hasContentType(MediaType.APPLICATION_PROBLEM_JSON);
    }

    @Test
    void rejectsTooLongName() {
        MvcTestResult result = createTeam("""
                {"sportCode": "FOOTBALL", "name": "%s", "createdBy": "%s"}
                """.formatted("x".repeat(51), createPlayer()));

        assertThat(result).hasStatus(HttpStatus.BAD_REQUEST);
    }

    @Test
    void creatorIsRequired() {
        assertThat(createTeam("{\"sportCode\": \"FOOTBALL\", \"name\": \"FC Boulot\"}"))
                .hasStatus(HttpStatus.BAD_REQUEST);
    }

    @Test
    void rejectsUnknownCreator() {
        String unknown = UUID.randomUUID().toString();

        MvcTestResult result = createTeam("""
                {"sportCode": "FOOTBALL", "name": "FC Boulot", "createdBy": "%s"}
                """.formatted(unknown));

        assertThat(result).hasStatus(HttpStatus.BAD_REQUEST);
        assertThat(result).bodyJson().extractingPath("$.detail").asString().contains("Unknown player: " + unknown);
    }

    @Test
    void guestCannotCreateATeam() {
        UUID guest = playerDirectory.registerGuest("Karim");

        MvcTestResult result = createTeam("""
                {"sportCode": "FOOTBALL", "name": "FC Boulot", "createdBy": "%s"}
                """.formatted(guest));

        assertThat(result).hasStatus(HttpStatus.BAD_REQUEST);
        assertThat(result).bodyJson().extractingPath("$.detail").asString().contains("guest cannot create a team");
    }

    @Test
    void rejectsUnknownSport() {
        MvcTestResult result = createTeam("""
                {"sportCode": "CURLING", "name": "FC Boulot", "createdBy": "%s"}
                """.formatted(createPlayer()));

        assertThat(result).hasStatus(HttpStatus.BAD_REQUEST);
        assertThat(result).bodyJson().extractingPath("$.detail").asString().contains("CURLING");
    }

    @Test
    void sameNameIsAllowedForTwoTeams() {
        // Team names are not unique: many groups call themselves "FC Boulot".
        assertThat(createTeam("""
                {"sportCode": "FOOTBALL", "name": "FC Boulot", "createdBy": "%s"}
                """.formatted(createPlayer()))).hasStatus(HttpStatus.CREATED);
        assertThat(createTeam("""
                {"sportCode": "FOOTBALL", "name": "FC Boulot", "createdBy": "%s"}
                """.formatted(createPlayer()))).hasStatus(HttpStatus.CREATED);
    }

    @Test
    void unknownTeamIsNotFound() {
        assertThat(mvc.get().uri("/api/teams/" + UUID.randomUUID()).exchange()).hasStatus(HttpStatus.NOT_FOUND);
    }

    private MvcTestResult createTeam(String body) {
        return mvc.post().uri("/api/teams")
                .contentType(MediaType.APPLICATION_JSON)
                .content(body)
                .exchange();
    }

    private String createPlayer() {
        MvcTestResult result = mvc.post().uri("/api/players")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"displayName\": \"Captain\"}")
                .exchange();
        String location = result.getResponse().getHeader("Location");
        return location.substring(location.lastIndexOf('/') + 1);
    }
}
