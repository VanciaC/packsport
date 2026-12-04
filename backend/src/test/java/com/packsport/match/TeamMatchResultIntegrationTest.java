package com.packsport.match;

import com.jayway.jsonpath.JsonPath;
import com.packsport.TestPlayers;
import com.packsport.TestcontainersConfiguration;
import com.packsport.account.internal.service.TokenService;
import com.packsport.player.PlayerDirectory;
import com.packsport.sport.Side;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.assertj.MockMvcTester;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * {@link MatchDirectory#playedByTeam}: a team's matches with a score, from its own side (US-11).
 */
@SpringBootTest
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
@Transactional
class TeamMatchResultIntegrationTest {

    @Autowired
    private MockMvcTester mvc;

    @Autowired
    private MatchScheduler scheduler;

    @Autowired
    private MatchDirectory directory;

    @Autowired
    private PlayerDirectory players;

    @Autowired
    private TokenService tokens;

    @Test
    void aTeamsMatchIsReadFromItsOwnSide() throws Exception {
        TestPlayers testPlayers = new TestPlayers(players, tokens);
        List<String> ids = testPlayers.create(10);
        List<UUID> all = ids.stream().map(UUID::fromString).toList();
        UUID home = team(testPlayers, ids.get(0), "Les Bleus");
        UUID away = team(testPlayers, ids.get(5), "Les Rouges");
        UUID scorer = all.get(5);
        UUID matchId = scheduler.scheduleTeamMatch(new TeamMatch("FOOTBALL",
                Instant.now().minus(2, ChronoUnit.HOURS), "Urban", null, 5, all.get(0),
                new TeamMatch.Side(home, "Les Bleus", all.subList(0, 5), all.get(0)),
                new TeamMatch.Side(away, "Les Rouges", all.subList(5, 10), scorer)));

        assertThat(directory.playedByTeam(away)).as("no score yet").isEmpty();

        assertThat(mvc.put().uri("/api/matches/" + matchId + "/score")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(ids.get(0)))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"periods\": [{\"sideA\": 1, \"sideB\": 3}]}")
                .exchange()).hasStatus2xxSuccessful();
        assertThat(mvc.put().uri("/api/matches/" + matchId + "/players/" + scorer + "/stats")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(ids.get(5)))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"stats\": {\"GOALS\": 2}}")
                .exchange()).hasStatus2xxSuccessful();

        assertThat(directory.playedByTeam(away)).singleElement().satisfies(result -> {
            assertThat(result.side()).isEqualTo(Side.B);
            assertThat(result.opponentName()).isEqualTo("Les Bleus");
            assertThat(result.opponentTeamId()).isEqualTo(home);
            assertThat(result.goalsFor()).isEqualTo(3);
            assertThat(result.goalsAgainst()).isEqualTo(1);
            assertThat(result.result()).isEqualTo(MatchResult.WIN);
            assertThat(result.goalsByPlayer()).isEqualTo(Map.of(scorer, 2));
        });
        assertThat(directory.playedByTeam(home)).singleElement()
                .satisfies(result -> assertThat(result.result()).isEqualTo(MatchResult.LOSS));

        // #175: the match shows the look of the team each side came from.
        assertThat(mvc.put().uri("/api/teams/" + away)
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(ids.get(5)))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"name\": \"Les Rouges\", \"color\": \"RED\"}")
                .exchange()).hasStatusOk();
        var match = mvc.get().uri("/api/matches/" + matchId)
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(ids.get(0))).exchange();
        assertThat(match).bodyJson().extractingPath("$.sideB.color").isEqualTo("RED");
        assertThat(match).bodyJson().extractingPath("$.sideA.color").isNull();
        assertThat(mvc.get().uri("/api/me/matches")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(ids.get(5))).exchange())
                .bodyJson().extractingPath("$[0].sideB.color").isEqualTo("RED");
    }

    private UUID team(TestPlayers testPlayers, String captain, String name) throws Exception {
        String body = mvc.post().uri("/api/teams")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(captain))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"sportCode\": \"FOOTBALL\", \"name\": \"" + name + "\"}")
                .exchange().getResponse().getContentAsString();
        return UUID.fromString(JsonPath.read(body, "$.id"));
    }
}
