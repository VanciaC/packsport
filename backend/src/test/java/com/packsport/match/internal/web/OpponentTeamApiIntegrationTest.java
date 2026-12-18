package com.packsport.match.internal.web;

import com.jayway.jsonpath.JsonPath;
import com.packsport.TestFriends;
import com.packsport.TestPlayers;
import com.packsport.TestcontainersConfiguration;
import com.packsport.account.internal.service.TokenService;
import com.packsport.match.MatchDirectory;
import com.packsport.match.internal.service.OpponentTeamService;
import com.packsport.player.PlayerDirectory;
import com.packsport.team.internal.model.Team;
import com.packsport.team.internal.model.TeamColor;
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

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * End-to-end test of #270: a leisure match against a team of the app, picked by its code. Its
 * captain or a manager accepts and ticks who played, then the match is "vérifié" and counts in the
 * team's record; declined or left unanswered for two days, side B is composed by hand.
 */
@SpringBootTest
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
@Transactional
class OpponentTeamApiIntegrationTest {

    @Autowired
    private MockMvcTester mvc;

    @Autowired
    private PlayerDirectory directory;

    @Autowired
    private TokenService tokens;

    @Autowired
    private TeamService teams;

    @Autowired
    private OpponentTeamService opponents;

    @Autowired
    private MatchDirectory matches;

    @Autowired
    private JdbcTemplate jdbc;

    @Autowired
    private EntityManager entityManager;

    private TestPlayers testPlayers;
    /** Alice and four friends. */
    private List<String> sideA;
    private String alice;
    /** Captain of the Lions. */
    private String leo;
    /** Six members of the Lions, Léo first. */
    private List<String> lions;
    private UUID lionsTeam;

    @BeforeEach
    void createPlayersAndTeam() {
        testPlayers = new TestPlayers(directory, tokens);
        sideA = testPlayers.create(5);
        alice = sideA.getFirst();
        new TestFriends(jdbc).befriend(alice, sideA);
        leo = testPlayers.create("Léo");
        Team team = teams.create(new CreateTeam("FOOTBALL", "Les Lions", TeamColor.RED, UUID.fromString(leo)));
        lions = new java.util.ArrayList<>(List.of(leo));
        for (String member : testPlayers.create(5)) {
            team.addMember(UUID.fromString(member), Instant.now());
            lions.add(member);
        }
        lionsTeam = team.getId();
    }

    @Test
    void theTeamAcceptsTicksWhoPlayedAndTheMatchCountsInItsRecord() {
        MvcTestResult created = createAgainst(lionsTeam);
        String match = id(created);
        assertThat(created).bodyJson().extractingPath("$.sideB.name").isEqualTo("Les Lions");
        assertThat(created).bodyJson().extractingPath("$.sideB.teamId").isEqualTo(lionsTeam.toString());
        assertThat(created).bodyJson().extractingPath("$.sideB.playerIds").asArray().isEmpty();
        assertThat(created).bodyJson().extractingPath("$.verified").isEqualTo(false);
        assertThat(created).bodyJson().extractingPath("$.opponentAnswerBy").isNotNull();

        // The score can be entered while the team has not answered; not the validation.
        assertThat(score(match)).hasStatusOk();
        assertThat(validate(match)).hasStatus(HttpStatus.BAD_REQUEST);

        MvcTestResult requests = get(leo, "/api/me/opponent-requests");
        assertThat(requests).bodyJson().extractingPath("$[0].match.id").isEqualTo(match);
        assertThat(requests).bodyJson().extractingPath("$[0].teamId").isEqualTo(lionsTeam.toString());
        assertThat(requests).bodyJson().extractingPath("$[0].createdByName").isNotNull();
        // A member who does not manage the team sees nothing, and cannot answer.
        assertThat(get(lions.get(1), "/api/me/opponent-requests")).bodyJson().extractingPath("$").asArray().isEmpty();
        assertThat(accept(lions.get(1), match, lions.subList(0, 5))).hasStatus(HttpStatus.FORBIDDEN);

        MvcTestResult accepted = accept(leo, match, lions.subList(0, 5));
        assertThat(accepted).hasStatusOk();
        assertThat(accepted).bodyJson().extractingPath("$.sideB.playerIds").asArray().hasSize(5);
        assertThat(accepted).bodyJson().extractingPath("$.sideB.referentId").isEqualTo(leo);
        assertThat(accepted).bodyJson().extractingPath("$.verified").isEqualTo(true);
        assertThat(accepted).bodyJson().extractingPath("$.opponentAnswerBy").isNull();
        assertThat(get(leo, "/api/me/opponent-requests")).bodyJson().extractingPath("$").asArray().isEmpty();

        // #349: the score entered meanwhile now waits for the Lions' answer.
        assertThat(validate(match)).hasStatus(HttpStatus.BAD_REQUEST);
        assertThat(mvc.post().uri("/api/matches/" + match + "/score-confirmation")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(leo)).exchange()).hasStatusOk();
        assertThat(validate(match)).hasStatusOk();
        assertThat(matches.playedByTeam(lionsTeam)).singleElement()
                .satisfies(result -> assertThat(result.matchId()).isEqualTo(UUID.fromString(match)));
    }

    @Test
    void guestsMakeUpTheFormatWhenFewerMembersPlayed() {
        String match = id(createAgainst(lionsTeam));

        MvcTestResult accepted = accept(leo, match, lions.subList(0, 3));

        assertThat(accepted).hasStatusOk();
        assertThat(accepted).bodyJson().extractingPath("$.sideB.playerIds").asArray().hasSize(5);
        assertThat(accepted).bodyJson().extractingPath("$.verified").isEqualTo(true);
    }

    @Test
    void onlyMembersOfTheTeamCanBeTicked() {
        String match = id(createAgainst(lionsTeam));
        List<String> ticked = List.of(lions.get(0), lions.get(1), lions.get(2), lions.get(3), sideA.get(1));

        assertThat(accept(leo, match, ticked)).hasStatus(HttpStatus.BAD_REQUEST)
                .bodyJson().extractingPath("$.detail").asString().contains("not a member");
    }

    @Test
    void aDeclinedRequestLeavesASideComposedByHandUnderTheSameName() {
        String match = id(createAgainst(lionsTeam));

        MvcTestResult declined = mvc.post().uri("/api/matches/" + match + "/opponent/decline")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(leo)).exchange();

        assertThat(declined).hasStatusOk();
        assertThat(declined).bodyJson().extractingPath("$.sideB.name").isEqualTo("Les Lions");
        assertThat(declined).bodyJson().extractingPath("$.sideB.teamId").isNull();
        assertThat(declined).bodyJson().extractingPath("$.sideB.playerIds").asArray().hasSize(5);
        assertThat(declined).bodyJson().extractingPath("$.verified").isEqualTo(false);
        // The match is complete again: scored and validated, it stays out of the team's record.
        assertThat(score(match)).hasStatusOk();
        assertThat(validate(match)).hasStatusOk();
        assertThat(matches.playedByTeam(lionsTeam)).isEmpty();
    }

    @Test
    void anUnansweredRequestExpiresAfterTwoDays() {
        String match = id(createAgainst(lionsTeam));
        entityManager.flush();
        jdbc.update("UPDATE match SET opponent_pending_since = now() - INTERVAL '49 hours' WHERE id = ?",
                UUID.fromString(match));
        entityManager.clear();

        assertThat(get(leo, "/api/me/opponent-requests")).bodyJson().extractingPath("$").asArray().isEmpty();
        assertThat(accept(leo, match, lions.subList(0, 5))).hasStatus(HttpStatus.BAD_REQUEST);
        assertThat(opponents.settleExpired()).isEqualTo(1);
        assertThat(get(alice, "/api/matches/" + match)).bodyJson()
                .extractingPath("$.sideB.playerIds").asArray().hasSize(5);
    }

    @Test
    void oneOfMyTeamsIsNeverTheOpponentAndSideBComesEmpty() {
        String lionsId = "\"teamId\": \"" + lionsTeam + "\"";
        assertThat(post(leo, body(lions.subList(0, 5), lionsId, List.of(), lionsId)))
                .as("Léo's own team").hasStatus(HttpStatus.BAD_REQUEST)
                .bodyJson().extractingPath("$.detail").asString().contains("cannot be the opponent");
        assertThat(post(alice, body(sideA, "", List.of(lions.get(1)), lionsId)))
                .as("players sent with the team").hasStatus(HttpStatus.BAD_REQUEST)
                .bodyJson().extractingPath("$.detail").asString().contains("without players");
        assertThat(post(alice, body(sideA, lionsId, lions.subList(1, 6), "")))
                .as("side A from a team that is not Alice's").hasStatus(HttpStatus.BAD_REQUEST)
                .bodyJson().extractingPath("$.detail").asString().contains("one of your teams");
    }

    private MvcTestResult createAgainst(UUID teamId) {
        MvcTestResult created = post(alice, body(sideA, "", List.of(), "\"teamId\": \"" + teamId + "\""));
        assertThat(created).hasStatus(HttpStatus.CREATED);
        return created;
    }

    private MvcTestResult post(String player, String body) {
        return mvc.post().uri("/api/matches")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(player))
                .contentType(MediaType.APPLICATION_JSON)
                .content(body)
                .exchange();
    }

    /** A played match: each side's players and extra fields ("teamId"). */
    private static String body(List<String> sideA, String extraA, List<String> sideB, String extraB) {
        return """
                {"sportCode": "FOOTBALL", "playedAt": "%s",
                 "sideA": {"playerIds": %s%s}, "sideB": {"playerIds": %s%s}}
                """.formatted(Instant.now().minus(1, ChronoUnit.DAYS),
                json(sideA), extraA.isEmpty() ? "" : ", " + extraA,
                json(sideB), extraB.isEmpty() ? "" : ", " + extraB);
    }

    private MvcTestResult accept(String player, String match, List<String> playerIds) {
        return mvc.post().uri("/api/matches/" + match + "/opponent/accept")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(player))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"playerIds\": " + json(playerIds) + "}")
                .exchange();
    }

    private MvcTestResult score(String match) {
        return mvc.put().uri("/api/matches/" + match + "/score")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(alice))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"periods\": [{\"sideA\": 3, \"sideB\": 1}]}")
                .exchange();
    }

    private MvcTestResult validate(String match) {
        return mvc.post().uri("/api/matches/" + match + "/validation")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(alice)).exchange();
    }

    private MvcTestResult get(String player, String uri) {
        return mvc.get().uri(uri).header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(player)).exchange();
    }

    private static String id(MvcTestResult created) {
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
