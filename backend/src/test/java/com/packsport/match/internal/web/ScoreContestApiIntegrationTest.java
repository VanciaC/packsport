package com.packsport.match.internal.web;

import com.jayway.jsonpath.JsonPath;
import com.packsport.TestFriends;
import com.packsport.TestPlayers;
import com.packsport.TestcontainersConfiguration;
import com.packsport.account.internal.service.TokenService;
import com.packsport.match.MatchDirectory;
import com.packsport.match.internal.service.ScoreContestService;
import com.packsport.player.PlayerDirectory;
import com.packsport.team.internal.model.Team;
import com.packsport.team.internal.model.TeamColor;
import com.packsport.team.internal.model.TeamRole;
import com.packsport.team.internal.service.CreateTeam;
import com.packsport.team.internal.service.TeamService;
import jakarta.persistence.EntityManager;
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
import java.util.UUID;
import java.util.stream.Collectors;
import java.util.stream.Stream;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * End-to-end test of #297: the opponent team contests the score, the creator accepts or proposes
 * another, until both agree; without an agreement within two days the match is deleted.
 */
@SpringBootTest
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
@Transactional
class ScoreContestApiIntegrationTest {

    @Autowired
    private MockMvcTester mvc;

    @Autowired
    private PlayerDirectory directory;

    @Autowired
    private TokenService tokens;

    @Autowired
    private TeamService teams;

    @Autowired
    private ScoreContestService contests;

    @Autowired
    private MatchDirectory matches;

    @Autowired
    private JdbcTemplate jdbc;

    @Autowired
    private EntityManager entityManager;

    private TestPlayers testPlayers;
    private String alice;
    /** Captain of the Lions, in the match. */
    private String leo;
    /** A member of the Lions in the match, who manages nothing. */
    private String member;
    private UUID lions;
    private Team team;
    /** Alice 3 - 1 Lions, the Lions having confirmed who played. */
    private String match;

    @BeforeEach
    void recordAMatchAgainstTheLions() throws Exception {
        testPlayers = new TestPlayers(directory, tokens);
        List<String> sideA = testPlayers.create(5);
        alice = sideA.getFirst();
        new TestFriends(jdbc).befriend(alice, sideA);
        leo = testPlayers.create("Léo");
        Team team = teams.create(new CreateTeam("FOOTBALL", "Les Lions", TeamColor.RED, UUID.fromString(leo)));
        List<String> others = testPlayers.create(4);
        others.forEach(id -> team.addMember(UUID.fromString(id), Instant.now()));
        member = others.getFirst();
        lions = team.getId();
        this.team = team;
        MvcTestResult created = post(alice, "/api/matches", """
                {"sportCode": "FOOTBALL", "playedAt": "%s",
                 "sideA": {"playerIds": %s}, "sideB": {"playerIds": [], "teamId": "%s"}}
                """.formatted(Instant.now().minus(Duration.ofDays(1)), json(sideA), lions));
        assertThat(created).hasStatus(HttpStatus.CREATED);
        match = JsonPath.read(created.getResponse().getContentAsString(), "$.id");
        assertThat(post(leo, "/api/matches/" + match + "/opponent/accept",
                "{\"playerIds\": " + json(Stream.concat(Stream.of(leo), others.stream()).toList()) + "}")).hasStatusOk();
        assertThat(score(alice, 3, 1)).hasStatusOk();
    }

    @Test
    void theCreatorAcceptsTheRealScore() {
        assertThat(mine(leo)).bodyJson().extractingPath("$[0].canContestScore").isEqualTo(true);
        assertThat(mine(leo)).bodyJson().extractingPath("$[0].canEnterScore").isEqualTo(false);
        assertThat(mine(member)).bodyJson().extractingPath("$[0].canContestScore").isEqualTo(false);
        assertThat(mine(alice)).bodyJson().extractingPath("$[0].canContestScore").isEqualTo(false);

        MvcTestResult contested = contest(leo, 3, 2);

        assertThat(contested).hasStatusOk();
        assertThat(contested).bodyJson().extractingPath("$.score.periods[0].sideB").isEqualTo(1);
        assertThat(contested).bodyJson().extractingPath("$.scoreContest.proposed[0].sideB").isEqualTo(2);
        assertThat(contested).bodyJson().extractingPath("$.scoreContest.answerSide").isEqualTo("A");
        assertThat(contested).bodyJson().extractingPath("$.scoreContest.answerBy").isNotNull();
        assertThat(toAnswer(alice)).bodyJson().extractingPath("$[0].match.id").isEqualTo(match);
        assertThat(toAnswer(alice)).bodyJson().extractingPath("$[0].proposedByName").asString().startsWith("Léo");
        assertThat(toAnswer(leo)).bodyJson().extractingPath("$").asArray().isEmpty();
        assertThat(validate()).hasStatus(HttpStatus.BAD_REQUEST);
        assertThat(matches.playedByTeam(lions)).as("out of the record while contested").isEmpty();

        MvcTestResult accepted = answer(alice, "/accept", null);

        assertThat(accepted).hasStatusOk();
        assertThat(accepted).bodyJson().extractingPath("$.score.periods[0].sideB").isEqualTo(2);
        assertThat(accepted).bodyJson().extractingPath("$.scoreContest").isNull();
        assertThat(toAnswer(alice)).bodyJson().extractingPath("$").asArray().isEmpty();
        assertThat(score(alice, 3, 1)).as("agreed for good").hasStatus(HttpStatus.BAD_REQUEST);
        assertThat(validate()).hasStatusOk();
        entityManager.flush();
        assertThat(matches.playedByTeam(lions)).singleElement()
                .satisfies(result -> assertThat(result.goalsFor()).isEqualTo(2));
    }

    @Test
    void theCreatorProposesAnotherScoreAndTheTeamAnswers() {
        contest(leo, 3, 3);

        assertThat(answer(alice, "/proposal", periods(3, 2))).hasStatusOk()
                .bodyJson().extractingPath("$.scoreContest.answerSide").isEqualTo("B");
        assertThat(toAnswer(alice)).bodyJson().extractingPath("$").asArray().isEmpty();
        assertThat(toAnswer(leo)).bodyJson().extractingPath("$[0].match.id").isEqualTo(match);
        assertThat(answer(alice, "/accept", null)).as("their own proposal").hasStatus(HttpStatus.FORBIDDEN);
        assertThat(answer(member, "/accept", null)).as("not a manager").hasStatus(HttpStatus.FORBIDDEN);
        assertThat(answer(leo, "/accept", null)).hasStatusOk()
                .bodyJson().extractingPath("$.score.periods[0].sideB").isEqualTo(2);
    }

    @Test
    void onlyTheOpponentTeamsManagersContestAndOnlyWithAnotherScore() {
        assertThat(contest(member, 3, 2)).hasStatus(HttpStatus.FORBIDDEN);
        assertThat(contest(alice, 3, 2)).hasStatus(HttpStatus.FORBIDDEN);
        assertThat(contest(leo, 3, 1)).hasStatus(HttpStatus.BAD_REQUEST);
        assertThat(score(leo, 1, 3)).as("no overwriting").hasStatus(HttpStatus.BAD_REQUEST);
        assertThat(answer(alice, "/accept", null)).as("nothing contested").hasStatus(HttpStatus.BAD_REQUEST);
        // #349: the Lions must answer the score first.
        assertThat(validate()).hasStatus(HttpStatus.BAD_REQUEST);
        assertThat(confirm(leo)).hasStatusOk();
        assertThat(validate()).hasStatusOk();
        assertThat(contest(leo, 3, 2)).as("final").hasStatus(HttpStatus.CONFLICT);
    }

    @Test
    void theStatsThatNoLongerFitTheAgreedScoreAreRemoved() {
        assertThat(stats(alice, alice, 3)).hasStatusOk();
        assertThat(stats(leo, leo, 1)).hasStatusOk();
        contest(leo, 2, 1);

        MvcTestResult accepted = answer(alice, "/accept", null);

        assertThat(accepted).hasStatusOk();
        assertThat(accepted).bodyJson().extractingPath("$.playerStats[*].playerId").asArray().containsExactly(leo);
    }

    @Test
    void withoutAnAgreementInTwoDaysTheMatchIsDeleted() {
        contest(leo, 3, 2);
        assertThat(contests.deleteWithoutAgreement()).as("still time").isZero();
        contestedHoursAgo(49);

        assertThat(toAnswer(alice)).bodyJson().extractingPath("$").asArray().isEmpty();
        assertThat(answer(alice, "/accept", null)).hasStatus(HttpStatus.BAD_REQUEST);
        assertThat(contests.deleteWithoutAgreement()).isEqualTo(1);
        entityManager.clear();
        assertThat(get(alice, "/api/matches/" + match)).hasStatus(HttpStatus.NOT_FOUND);
    }

    @Test
    void aCaptainWhoDidNotPlayFindsTheMatchUntilItIsValidated() {
        entityManager.flush();
        jdbc.update("DELETE FROM match_player WHERE player_id = ?", UUID.fromString(leo));
        entityManager.clear();

        assertThat(mine(leo)).bodyJson().extractingPath("$[0].id").isEqualTo(match);
        assertThat(mine(leo)).bodyJson().extractingPath("$[0].mySide").isNull();
        assertThat(mine(leo)).bodyJson().extractingPath("$[0].canContestScore").isEqualTo(true);
        assertThat(contest(leo, 3, 2)).hasStatusOk();
        assertThat(answer(alice, "/accept", null)).hasStatusOk();
        entityManager.flush();
        assertThat(mine(leo)).bodyJson().extractingPath("$[0].scoreAgreed").isEqualTo(true);
        assertThat(mine(alice)).bodyJson().extractingPath("$").asArray().hasSize(1);
    }

    @Test
    void whenTheOpponentTeamIsGoneTheScoreStays() {
        contest(leo, 3, 2);
        contestedHoursAgo(49);
        jdbc.update("UPDATE match SET side_b_team_id = NULL WHERE id = ?", UUID.fromString(match));

        assertThat(contests.deleteWithoutAgreement()).isZero();
        assertThat(get(alice, "/api/matches/" + match)).hasStatusOk()
                .bodyJson().extractingPath("$.scoreContest").isNull();
    }

    // #349: the opponent team answers the score side A entered.

    @Test
    void scoreCorrectMakesTheScoreFinalAndLetsTheCreatorValidate() {
        assertThat(mine(alice)).bodyJson().extractingPath("$[0].scoreAnswerBy").isNotNull();
        assertThat(mine(alice)).bodyJson().extractingPath("$[0].canConfirmScore").isEqualTo(false);
        assertThat(mine(leo)).bodyJson().extractingPath("$[0].canConfirmScore").isEqualTo(true);
        assertThat(mine(member)).bodyJson().extractingPath("$[0].canConfirmScore").isEqualTo(false);
        assertThat(validate()).as("waits for the Lions").hasStatus(HttpStatus.BAD_REQUEST);
        assertThat(confirm(member)).as("not a manager").hasStatus(HttpStatus.FORBIDDEN);
        assertThat(confirm(alice)).as("not their team").hasStatus(HttpStatus.FORBIDDEN);

        assertThat(confirm(leo)).hasStatusOk();

        entityManager.flush();
        assertThat(mine(alice)).bodyJson().extractingPath("$[0].scoreAgreed").isEqualTo(true);
        assertThat(mine(alice)).bodyJson().extractingPath("$[0].scoreAnswerBy").isNull();
        assertThat(mine(leo)).bodyJson().extractingPath("$[0].canContestScore").isEqualTo(false);
        assertThat(confirm(leo)).as("already answered").hasStatus(HttpStatus.BAD_REQUEST);
        assertThat(score(alice, 4, 1)).as("final").hasStatus(HttpStatus.BAD_REQUEST);
        assertThat(validate()).hasStatusOk();
    }

    @Test
    void withoutAnAnswerInTwoDaysTheScoreStands() {
        entityManager.flush();
        jdbc.update("UPDATE match SET score_answer_since = ? WHERE id = ?",
                java.sql.Timestamp.from(Instant.now().minus(Duration.ofHours(49))), UUID.fromString(match));
        entityManager.clear();

        assertThat(mine(leo)).bodyJson().extractingPath("$[0].canConfirmScore").isEqualTo(false);
        assertThat(confirm(leo)).hasStatus(HttpStatus.BAD_REQUEST);
        assertThat(validate()).hasStatusOk();
    }

    @Test
    void aManagerWhoDidNotPlayEntersTheirTeamsStats() {
        String nina = testPlayers.create("Nina");
        team.addMember(UUID.fromString(nina), Instant.now());
        team.changeRole(UUID.fromString(nina), TeamRole.MANAGER);
        entityManager.flush();
        assertThat(mine(leo)).bodyJson().extractingPath("$[0].statsToEnter").asArray().containsExactly("B");
        assertThat(mine(alice)).bodyJson().extractingPath("$[0].statsToEnter").asArray().containsExactly("A");
        assertThat(mine(nina)).bodyJson().extractingPath("$[0].canManage").asArray().containsExactly("B");

        assertThat(stats(alice, member, 1)).as("the creator no longer does").hasStatus(HttpStatus.BAD_REQUEST);
        assertThat(stats(nina, member, 1)).hasStatusOk();

        entityManager.flush();
        assertThat(mine(leo)).bodyJson().extractingPath("$[0].statsToEnter").asArray().isEmpty();
        assertThat(mine(alice)).bodyJson().extractingPath("$[0].statsToEnter").asArray().containsExactly("A");
        assertThat(confirm(nina)).as("a manager answers the score too").hasStatusOk();
    }

    private MvcTestResult confirm(String player) {
        return post(player, "/api/matches/" + match + "/score-confirmation", null);
    }

    private void contestedHoursAgo(int hours) {
        entityManager.flush();
        jdbc.update("UPDATE match SET score_contested_at = now() - make_interval(hours => ?) WHERE id = ?",
                hours, UUID.fromString(match));
        entityManager.clear();
    }

    private MvcTestResult contest(String player, int sideA, int sideB) {
        return answer(player, "", periods(sideA, sideB));
    }

    private MvcTestResult answer(String player, String path, String body) {
        return post(player, "/api/matches/" + match + "/score-contest" + path, body);
    }

    private MvcTestResult score(String player, int sideA, int sideB) {
        return put(player, "/api/matches/" + match + "/score", periods(sideA, sideB));
    }

    private MvcTestResult stats(String by, String player, int goals) {
        return put(by, "/api/matches/" + match + "/players/" + player + "/stats",
                "{\"stats\": {\"GOALS\": " + goals + ", \"ASSISTS\": 0}}");
    }

    private MvcTestResult validate() {
        return post(alice, "/api/matches/" + match + "/validation", null);
    }

    private MvcTestResult mine(String player) {
        return get(player, "/api/me/matches");
    }

    private MvcTestResult toAnswer(String player) {
        return get(player, "/api/me/score-contests");
    }

    private MvcTestResult get(String player, String uri) {
        return mvc.get().uri(uri).header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(player)).exchange();
    }

    private MvcTestResult post(String player, String uri, String body) {
        var request = mvc.post().uri(uri).header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(player));
        return (body == null ? request : request.contentType(MediaType.APPLICATION_JSON).content(body)).exchange();
    }

    private MvcTestResult put(String player, String uri, String body) {
        return mvc.put().uri(uri).header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(player))
                .contentType(MediaType.APPLICATION_JSON).content(body).exchange();
    }

    private static String periods(int sideA, int sideB) {
        return "{\"periods\": [{\"sideA\": " + sideA + ", \"sideB\": " + sideB + "}]}";
    }

    private static String json(List<String> ids) {
        return ids.stream().map(id -> "\"" + id + "\"").collect(Collectors.joining(", ", "[", "]"));
    }
}
