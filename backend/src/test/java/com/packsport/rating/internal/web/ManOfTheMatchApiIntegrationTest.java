package com.packsport.rating.internal.web;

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

import java.util.ArrayList;
import java.util.List;
import java.util.stream.Collectors;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * The man of the match end to end (US-25, #45): the winning side's players, or everyone after a
 * draw; never oneself; one vote per player, changeable while open; ties; the card's counter.
 * Each test is rolled back.
 */
@SpringBootTest
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
@Transactional
class ManOfTheMatchApiIntegrationTest {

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
    private List<String> winners;
    private List<String> losers;

    @BeforeEach
    void createPlayers() {
        testPlayers = new TestPlayers(directory, tokens);
        testFriends = new TestFriends(jdbc);
        winners = testPlayers.create(5);
        losers = testPlayers.create(5);
    }

    @Test
    void theCandidatesAreTheWinners() throws Exception {
        String match = match("[{\"sideA\": 3, \"sideB\": 2}]");

        MvcTestResult forLoser = ballot(match, losers.get(0));
        assertThat(forLoser).hasStatusOk();
        assertThat(forLoser).bodyJson().extractingPath("$.winner").isEqualTo("A");
        assertThat(forLoser).bodyJson().extractingPath("$.candidates[*].playerId").asArray()
                .containsExactlyInAnyOrderElementsOf(winners);
        // A winner does not see themselves among the candidates.
        assertThat(ballot(match, winners.get(0))).bodyJson().extractingPath("$.candidates.length()").isEqualTo(4);

        MvcTestResult refused = vote(match, winners.get(0), losers.get(1));
        assertThat(refused).hasStatus(HttpStatus.BAD_REQUEST);
        assertThat(refused).bodyJson().extractingPath("$.detail")
                .isEqualTo("The man of the match is a player of the winning team");
    }

    @Test
    void afterADrawEveryoneIsACandidate() throws Exception {
        String match = match("[{\"sideA\": 2, \"sideB\": 2}]");

        MvcTestResult ballot = ballot(match, winners.get(0));

        assertThat(ballot).bodyJson().extractingPath("$.winner").isNull();
        assertThat(ballot).bodyJson().extractingPath("$.candidates.length()").isEqualTo(9);
        assertThat(vote(match, winners.get(0), losers.get(0))).hasStatusOk();
    }

    @Test
    void oneVotePerPlayerThatCanChange() throws Exception {
        String match = match("[{\"sideA\": 3, \"sideB\": 2}]");

        vote(match, losers.get(0), winners.get(1));
        MvcTestResult changed = vote(match, losers.get(0), winners.get(2));

        assertThat(changed).hasStatusOk();
        assertThat(changed).bodyJson().extractingPath("$.myVote").isEqualTo(winners.get(2));
        assertThat(changed).bodyJson().extractingPath("$.leaders").asArray().containsExactly(winners.get(2));
        assertThat(changed).bodyJson().extractingPath("$.candidates[0].votes").isEqualTo(1);
    }

    @Test
    void neverForOneselfNorFromOutside() throws Exception {
        String match = match("[{\"sideA\": 3, \"sideB\": 2}]");
        String stranger = testPlayers.create("Stranger");

        assertThat(vote(match, winners.get(0), winners.get(0))).hasStatus(HttpStatus.BAD_REQUEST)
                .bodyJson().extractingPath("$.detail").isEqualTo("A player cannot vote for themselves");
        assertThat(vote(match, stranger, winners.get(0))).hasStatus(HttpStatus.BAD_REQUEST)
                .bodyJson().extractingPath("$.detail").isEqualTo("Only a player of the match can vote");
    }

    @Test
    void everyPlayerTiedAtTheTopIsManOfTheMatch() throws Exception {
        String match = match("[{\"sideA\": 3, \"sideB\": 2}]");
        vote(match, losers.get(0), winners.get(1));
        vote(match, losers.get(1), winners.get(2));

        assertThat(ballot(match, losers.get(2))).bodyJson().extractingPath("$.leaders").asArray()
                .containsExactlyInAnyOrder(winners.get(1), winners.get(2));
    }

    @Test
    void theVoteOpensOnceTheMatchIsValidated() throws Exception {
        String match = match(null);

        assertThat(vote(match, losers.get(0), winners.get(1))).hasStatus(HttpStatus.CONFLICT)
                .bodyJson().extractingPath("$.detail").isEqualTo("The vote opens once the match is validated");
    }

    @Test
    void theCardCountsTheTitlesUnlessHidden() throws Exception {
        String star = winners.get(1);
        String match = match("[{\"sideA\": 3, \"sideB\": 2}]");
        vote(match, losers.get(0), star);
        vote(match, losers.get(1), star);

        assertThat(card(star)).bodyJson().extractingPath("$.manOfTheMatch").isEqualTo(1);
        assertThat(card(winners.get(2))).bodyJson().extractingPath("$.manOfTheMatch").isEqualTo(0);

        MvcTestResult hidden = mvc.put().uri("/api/me/card-display")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(star))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"showPosition\": true, \"showStrongFoot\": true, \"showAtout\": true, "
                        + "\"showManOfTheMatch\": false}")
                .exchange();
        assertThat(hidden).hasStatus(HttpStatus.NO_CONTENT);
        assertThat(card(star)).bodyJson().extractingPath("$.manOfTheMatch").isNull();

        // An older app sends the three switches only: the choice stays hidden.
        mvc.put().uri("/api/me/card-display")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(star))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"showPosition\": true, \"showStrongFoot\": true, \"showAtout\": true}")
                .exchange();
        assertThat(card(star)).bodyJson().extractingPath("$.manOfTheMatch").isNull();
    }

    /** A 5-a-side match created by the first winner, side A the winners; the score if given. */
    private String match(String periods) throws Exception {
        String creator = winners.get(0);
        testFriends.befriend(creator, winners, losers);
        MvcTestResult created = mvc.post().uri("/api/matches")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(creator))
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"sportCode": "FOOTBALL", "playedAt": "2026-11-26T19:00:00Z",
                         "sideA": {"playerIds": %s}, "sideB": {"playerIds": %s}}
                        """.formatted(json(winners), json(losers)))
                .exchange();
        assertThat(created).hasStatus(HttpStatus.CREATED);
        String id = JsonPath.read(created.getResponse().getContentAsString(), "$.id");
        if (periods != null) {
            assertThat(mvc.put().uri("/api/matches/" + id + "/score")
                    .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(creator))
                    .contentType(MediaType.APPLICATION_JSON)
                    .content("{\"periods\": " + periods + "}")
                    .exchange()).hasStatusOk();
            // #269: rating opens once the creator validates the match.
            assertThat(mvc.post().uri("/api/matches/" + id + "/validation")
                    .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(creator)).exchange()).hasStatusOk();
        }
        return id;
    }

    private MvcTestResult ballot(String match, String as) {
        return mvc.get().uri("/api/matches/" + match + "/man-of-the-match")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(as)).exchange();
    }

    private MvcTestResult vote(String match, String voter, String voted) {
        return mvc.put().uri("/api/matches/" + match + "/man-of-the-match")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(voter))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"playerId\": \"" + voted + "\"}")
                .exchange();
    }

    private MvcTestResult card(String player) {
        return mvc.get().uri("/api/players/" + player + "/card?sportCode=FOOTBALL")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(player)).exchange();
    }

    private static String json(List<String> ids) {
        return new ArrayList<>(ids).stream().map(id -> "\"" + id + "\"").collect(Collectors.joining(",", "[", "]"));
    }
}
