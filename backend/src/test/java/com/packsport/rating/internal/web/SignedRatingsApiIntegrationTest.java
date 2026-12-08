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
 * End-to-end test of US-58 (#187): a rater signs a rating, the rated player sees it on the match
 * card, and RG-05 keeps a lone anonymous rating out until another one comes. Side A is
 * {@code target} plus four teammates; side B five opponents. Each test is rolled back.
 */
@SpringBootTest
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
@Transactional
class SignedRatingsApiIntegrationTest {

    private static final String EIGHT = """
            "scores": {"SPEED": 8, "TECHNIQUE": 8, "PASSING": 8, "SHOOTING": 8,
                       "DEFENDING": 8, "TEAMWORK": 8, "FAIR_PLAY": 9}""";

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
    private String target;
    private List<String> teammates;
    private List<String> opponents;

    @BeforeEach
    void createPlayers() {
        testPlayers = new TestPlayers(directory, tokens);
        testFriends = new TestFriends(jdbc);
        target = testPlayers.create("Léa");
        teammates = testPlayers.create(4);
        opponents = testPlayers.create(5);
    }

    @Test
    void aRatingIsAnonymousUntilSignedAndKeepsTheChoice() {
        String match = createMatchWithScore();

        MvcTestResult anonymous = rate(match, teammates.get(0), target, null);
        assertThat(anonymous).bodyJson().extractingPath("$.signed").isEqualTo(false);

        assertThat(rate(match, teammates.get(0), target, true)).bodyJson().extractingPath("$.signed").isEqualTo(true);
        // Sent again without saying: still signed.
        assertThat(rate(match, teammates.get(0), target, null)).bodyJson().extractingPath("$.signed").isEqualTo(true);
        assertThat(rate(match, teammates.get(0), target, false)).bodyJson().extractingPath("$.signed").isEqualTo(false);
    }

    @Test
    void theRatingPageSaysWhichRatingsAreSigned() {
        String match = createMatchWithScore();
        rate(match, teammates.get(0), target, true);

        MvcTestResult toRate = mvc.get().uri("/api/me/matches-to-rate")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(teammates.get(0)))
                .exchange();

        assertThat(toRate).hasStatusOk();
        assertThat(toRate).bodyJson()
                .extractingPath("$[0].teammates[?(@.playerId == '" + target + "')].signed")
                .asArray().containsExactly(true);
    }

    @Test
    void theRatedPlayerSeesTheSignedRatingsOnTheMatchCard() {
        String match = createMatchWithScore();
        unlock(match);
        rate(match, teammates.get(0), target, true);
        rate(match, teammates.get(1), target, false);
        rate(match, teammates.get(2), target, false);

        MvcTestResult card = ownCard("LAST_MATCH");

        assertThat(card).hasStatusOk();
        assertThat(card).bodyJson().extractingPath("$.signedRatings.length()").isEqualTo(1);
        assertThat(card).bodyJson().extractingPath("$.signedRatings[0].raterId").isEqualTo(teammates.get(0));
        assertThat(card).bodyJson().extractingPath("$.signedRatings[0].raterName").isNotNull();
        assertThat(card).bodyJson().extractingPath("$.signedRatings[0].overall").isEqualTo(8.0);
        assertThat(card).bodyJson().extractingPath("$.signedRatings[0].scores.length()").isEqualTo(7);
        assertThat(card).bodyJson().extractingPath("$.signedRatings[0].scores[6].code").isEqualTo("FAIR_PLAY");
        assertThat(card).bodyJson().extractingPath("$.anonymousWaiting").isEqualTo(false);
        assertThat(card).bodyJson().extractingPath("$.ratedBy").isEqualTo(3);
    }

    @Test
    void signedRatingsStayOnTheMatchCardAndWithTheRatedPlayer() {
        String match = createMatchWithScore();
        unlock(match);
        rate(match, teammates.get(0), target, true);

        assertThat(ownCard("ALL_TIME")).bodyJson().extractingPath("$.signedRatings.length()").isEqualTo(0);
        MvcTestResult seenByAnother = mvc.get()
                .uri("/api/players/" + target + "/card?sportCode=FOOTBALL&period=LAST_MATCH")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(teammates.get(1)))
                .exchange();
        assertThat(seenByAnother).bodyJson().extractingPath("$.signedRatings.length()").isEqualTo(0);
    }

    @Test
    void aSharedProfileShowsTheAveragesButNoRatingOfItsOwn() {
        String match = createMatchWithScore();
        unlock(match);
        rate(match, teammates.get(0), target, true);
        rate(match, teammates.get(1), target, false);
        rate(match, teammates.get(2), target, false);

        // US-61: opened from a link, without an account.
        MvcTestResult shared = mvc.get()
                .uri("/api/public/players/" + target + "/card?sportCode=FOOTBALL")
                .exchange();

        assertThat(shared).hasStatusOk();
        assertThat(shared).bodyJson().extractingPath("$.ratedBy").isEqualTo(3);
        assertThat(shared).bodyJson().extractingPath("$.overall").isEqualTo(8.0);
        assertThat(shared).bodyJson().extractingPath("$.categories.length()").isEqualTo(6);
        // Never a signed rating, an anonymous one waiting, or a locked match (RG-09, US-58, RG-04).
        assertThat(shared).bodyJson().doesNotHavePath("$.signedRatings");
        assertThat(shared).bodyJson().doesNotHavePath("$.anonymousWaiting");
        assertThat(shared).bodyJson().doesNotHavePath("$.lockedMatch");
    }

    @Test
    void aLoneAnonymousRatingWaitsForAnotherOne() {
        String match = createMatchWithScore();
        unlock(match);
        rate(match, teammates.get(0), target, true);
        rate(match, teammates.get(1), target, true);
        rate(match, teammates.get(2), target, true);
        rate(match, teammates.get(3), target, false);

        // RG-05: three signed values are known, the median would give the anonymous one away.
        MvcTestResult waiting = ownCard("LAST_MATCH");
        assertThat(waiting).bodyJson().extractingPath("$.anonymousWaiting").isEqualTo(true);
        assertThat(waiting).bodyJson().extractingPath("$.ratedBy").isEqualTo(3);

        rate(match, opponents.get(2), target, false);

        MvcTestResult counted = ownCard("LAST_MATCH");
        assertThat(counted).bodyJson().extractingPath("$.anonymousWaiting").isEqualTo(false);
        assertThat(counted).bodyJson().extractingPath("$.ratedBy").isEqualTo(5);
    }

    @Test
    void aLockedMatchShowsNoSignedRating() {
        String match = createMatchWithScore();
        rate(match, teammates.get(0), target, true);

        // RG-04: the target rated nobody, the match counts nowhere yet.
        assertThat(ownCard("LAST_MATCH")).bodyJson().extractingPath("$.signedRatings.length()").isEqualTo(0);
    }

    private MvcTestResult ownCard(String period) {
        return mvc.get().uri("/api/players/" + target + "/card?sportCode=FOOTBALL&period=" + period)
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(target))
                .exchange();
    }

    /** RG-04: the target rates two opponents, so the match counts on their card. */
    private void unlock(String matchId) {
        rate(matchId, target, opponents.get(0), null);
        rate(matchId, target, opponents.get(1), null);
    }

    private MvcTestResult rate(String matchId, String raterId, String ratedId, Boolean signed) {
        String body = "{" + EIGHT + (signed == null ? "" : ", \"signed\": " + signed) + "}";
        MvcTestResult result = mvc.put().uri("/api/matches/" + matchId + "/ratings/" + ratedId)
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(raterId))
                .contentType(MediaType.APPLICATION_JSON)
                .content(body)
                .exchange();
        assertThat(result).hasStatusOk();
        return result;
    }

    private String createMatchWithScore() {
        List<String> sideA = new ArrayList<>(teammates);
        sideA.add(target);
        testFriends.befriend(teammates.get(0), sideA, opponents);
        MvcTestResult created = mvc.post().uri("/api/matches")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(teammates.get(0)))
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"sportCode": "FOOTBALL", "playedAt": "2026-11-26T19:00:00Z",
                         "sideA": {"playerIds": %s}, "sideB": {"playerIds": %s}}
                        """.formatted(json(sideA), json(opponents)))
                .exchange();
        assertThat(created).hasStatus(HttpStatus.CREATED);
        String matchId;
        try {
            matchId = JsonPath.read(created.getResponse().getContentAsString(), "$.id");
        } catch (Exception e) {
            throw new IllegalStateException(e);
        }
        MvcTestResult score = mvc.put().uri("/api/matches/" + matchId + "/score")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(teammates.get(0)))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"periods\": [{\"sideA\": 3, \"sideB\": 2}]}")
                .exchange();
        assertThat(score).hasStatusOk();
        // #269: rating opens once the creator validates the match.
        assertThat(mvc.post().uri("/api/matches/" + matchId + "/validation")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(teammates.get(0))).exchange()).hasStatusOk();
        return matchId;
    }

    private static String json(List<String> ids) {
        return ids.stream().map(id -> "\"" + id + "\"").collect(Collectors.joining(", ", "[", "]"));
    }
}
