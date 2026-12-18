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

import java.time.Duration;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;
import java.util.stream.Collectors;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * End-to-end test of the card history (US-18): one row per match the player was rated in, and
 * the card of each match. Side A is {@code target} plus four teammates who rate them; side B
 * five opponents. Each test is rolled back.
 */
@SpringBootTest
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
@Transactional
class CardHistoryApiIntegrationTest {

    private static final String HIGH = scores(8);
    private static final String LOW = scores(4);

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
    void listsTheRatedMatchesLatestFirstWithTheirOwnRating() {
        String old = createMatchWithScore(daysAgo(40), 1, 3);
        unlock(old);
        rateByThree(old, LOW);
        String recent = createMatchWithScore(daysAgo(5), 3, 2);
        unlock(recent);
        rateByThree(recent, HIGH);

        MvcTestResult history = history("ALL_TIME");

        assertThat(history).hasStatusOk();
        assertThat(history).bodyJson().extractingPath("$.matches.length()").isEqualTo(2);
        assertThat(history).bodyJson().extractingPath("$.matches[0].matchId").isEqualTo(recent);
        assertThat(history).bodyJson().extractingPath("$.matches[0].overall").isEqualTo(8.0);
        assertThat(history).bodyJson().extractingPath("$.matches[0].result").isEqualTo("WIN");
        assertThat(history).bodyJson().extractingPath("$.matches[0].side").isEqualTo("A");
        assertThat(history).bodyJson().extractingPath("$.matches[0].score[0].sideA").isEqualTo(3);
        assertThat(history).bodyJson().extractingPath("$.matches[0].locked").isEqualTo(false);
        assertThat(history).bodyJson().extractingPath("$.matches[1].matchId").isEqualTo(old);
        assertThat(history).bodyJson().extractingPath("$.matches[1].overall").isEqualTo(4.0);
        assertThat(history).bodyJson().extractingPath("$.matches[1].result").isEqualTo("LOSS");
        // US-31: each radar category of the match, in the sport's order.
        assertThat(history).bodyJson().extractingPath("$.matches[0].categories.length()").isEqualTo(6);
        assertThat(history).bodyJson().extractingPath("$.matches[0].categories[0].code").isEqualTo("SPEED");
        assertThat(history).bodyJson().extractingPath("$.matches[0].categories[0].rating").isEqualTo(8.0);
        assertThat(history).bodyJson().extractingPath("$.matches[1].categories[0].rating").isEqualTo(4.0);
    }

    @Test
    void eachRowHasThePlayersOwnStatsAndTitle() {
        // US-36: the best match on the back of the card shows them.
        String scored = createMatchWithScore(daysAgo(5), 4, 1, "{\"GOALS\": 2, \"ASSISTS\": 1}");
        unlock(scored);
        rateByThree(scored, HIGH);
        assertThat(mvc.put().uri("/api/matches/" + scored + "/man-of-the-match")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(teammates.get(1)))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"playerId\": \"" + target + "\"}")
                .exchange()).hasStatusOk();
        String quiet = createMatchWithScore(daysAgo(10), 0, 0);
        unlock(quiet);
        rateByThree(quiet, LOW);

        MvcTestResult history = history("ALL_TIME");

        assertThat(history).bodyJson().extractingPath("$.matches[0].stats[*].code").asArray()
                .containsExactly("GOALS", "ASSISTS");
        assertThat(history).bodyJson().extractingPath("$.matches[0].stats[*].value").asArray().containsExactly(2, 1);
        assertThat(history).bodyJson().extractingPath("$.matches[0].manOfTheMatch").isEqualTo(true);
        assertThat(history).bodyJson().extractingPath("$.matches[1].stats[*].value").asArray().containsExactly(0, 0);
        assertThat(history).bodyJson().extractingPath("$.matches[1].manOfTheMatch").isEqualTo(false);
    }

    @Test
    void thePeriodFiltersTheMatches() {
        String old = createMatchWithScore(daysAgo(40), 3, 2);
        unlock(old);
        rateByThree(old, HIGH);
        String recent = createMatchWithScore(daysAgo(5), 3, 2);
        unlock(recent);
        rateByThree(recent, HIGH);

        MvcTestResult history = history("LAST_30_DAYS");

        assertThat(history).hasStatusOk();
        assertThat(history).bodyJson().extractingPath("$.period").isEqualTo("LAST_30_DAYS");
        assertThat(history).bodyJson().extractingPath("$.periodStart").isNotNull();
        assertThat(history).bodyJson().extractingPath("$.matches.length()").isEqualTo(1);
        assertThat(history).bodyJson().extractingPath("$.matches[0].matchId").isEqualTo(recent);
    }

    @Test
    void aMatchWithoutRatingsIsListedWaitingForThem() {
        String match = createMatchWithScore(daysAgo(5), 3, 2);
        // Unlocked (RG-04), but nobody rated the target.
        unlock(match);

        // #343: a match played is history, rated or not; it says it has no rater yet.
        MvcTestResult history = history("ALL_TIME");
        assertThat(history).bodyJson().extractingPath("$.matches.length()").isEqualTo(1);
        assertThat(history).bodyJson().extractingPath("$.matches[0].matchId").isEqualTo(match);
        assertThat(history).bodyJson().extractingPath("$.matches[0].locked").isEqualTo(false);
        assertThat(history).bodyJson().extractingPath("$.matches[0].raters").isEqualTo(0);
        assertThat(history).bodyJson().extractingPath("$.matches[0].overall").isNull();
    }

    @Test
    void aMatchToComeIsNotHistoryYet() {
        createMatch(Instant.now().plus(Duration.ofDays(3)));

        assertThat(history("ALL_TIME")).bodyJson().extractingPath("$.matches.length()").isEqualTo(0);
    }

    @Test
    void eachRowCountsItsRaters() {
        String match = createMatchWithScore(daysAgo(5), 3, 2);
        unlock(match);
        rate(match, teammates.get(0), target, HIGH);
        rate(match, teammates.get(1), target, HIGH);
        String other = createMatchWithScore(daysAgo(10), 3, 2);
        unlock(other);
        rateByThree(other, HIGH);

        MvcTestResult history = history("ALL_TIME");

        assertThat(history).bodyJson().extractingPath("$.matches[0].raters").isEqualTo(2);
        assertThat(history).bodyJson().extractingPath("$.matches[1].raters").isEqualTo(3);
    }

    @Test
    void aRatingUnderThreeRatersStaysHidden() {
        String match = createMatchWithScore(daysAgo(5), 3, 2);
        unlock(match);
        rate(match, teammates.get(0), target, HIGH);

        MvcTestResult history = history("ALL_TIME");

        assertThat(history).bodyJson().extractingPath("$.matches[0].matchId").isEqualTo(match);
        assertThat(history).bodyJson().extractingPath("$.matches[0].overall").isNull();
        assertThat(history).bodyJson().extractingPath("$.matches[0].categories[0].rating").isNull();
    }

    @Test
    void aLockedMatchIsListedWithoutItsRating() {
        String match = createMatchWithScore(daysAgo(1), 3, 2);
        rateByThree(match, HIGH);

        MvcTestResult history = history("ALL_TIME");

        assertThat(history).bodyJson().extractingPath("$.matches.length()").isEqualTo(1);
        assertThat(history).bodyJson().extractingPath("$.matches[0].locked").isEqualTo(true);
        // RG-04: not even how many rated it.
        assertThat(history).bodyJson().extractingPath("$.matches[0].raters").isEqualTo(0);
        assertThat(history).bodyJson().extractingPath("$.matches[0].overall").isNull();
        assertThat(history).bodyJson().extractingPath("$.matches[0].categories[0].rating").isNull();
        // Its card stays hidden too.
        assertThat(matchCard(target, match)).hasStatus(HttpStatus.NOT_FOUND);
    }

    @Test
    void aMatchCardCountsThatMatchOnlyAndComparesWithTheOneBefore() {
        String first = createMatchWithScore(daysAgo(40), 3, 2);
        unlock(first);
        rateByThree(first, LOW);
        String second = createMatchWithScore(daysAgo(20), 3, 2);
        unlock(second);
        rateByThree(second, HIGH);
        String third = createMatchWithScore(daysAgo(5), 3, 2);
        unlock(third);
        rateByThree(third, LOW);

        MvcTestResult card = matchCard(target, second);

        assertThat(card).hasStatusOk();
        assertThat(card).bodyJson().extractingPath("$.period").isEqualTo("MATCH");
        assertThat(card).bodyJson().extractingPath("$.overall").isEqualTo(8.0);
        // Compared with the first match (4.0), not with the latest one.
        assertThat(card).bodyJson().extractingPath("$.overallChange").isEqualTo(4.0);
        assertThat(card).bodyJson().extractingPath("$.matchesRated").isEqualTo(1);
        assertThat(card).bodyJson().extractingPath("$.matchesPlayed").isEqualTo(1);
        assertThat(card).bodyJson().extractingPath("$.record.wins").isEqualTo(1);
    }

    @Test
    void aMatchCardOfAMatchWithoutRatingsIsNotFound() {
        String match = createMatchWithScore(daysAgo(5), 3, 2);

        assertThat(matchCard(target, match)).hasStatus(HttpStatus.NOT_FOUND);
    }

    @Test
    void aMatchCardNeedsBothThePeriodAndTheMatch() {
        String match = createMatchWithScore(daysAgo(5), 3, 2);

        assertThat(card("?sportCode=FOOTBALL&period=MATCH")).hasStatus(HttpStatus.BAD_REQUEST);
        assertThat(card("?sportCode=FOOTBALL&period=ALL_TIME&matchId=" + match))
                .hasStatus(HttpStatus.BAD_REQUEST);
    }

    @Test
    void theHistoryOnlyListsMatchesOverAPeriod() {
        assertThat(history("LAST_MATCH")).hasStatus(HttpStatus.BAD_REQUEST);
        assertThat(history("MATCH")).hasStatus(HttpStatus.BAD_REQUEST);
    }

    @Test
    void anUnknownSportIsRejected() {
        MvcTestResult history = mvc.get().uri("/api/me/card/history?sportCode=CURLING")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(target))
                .exchange();

        assertThat(history).hasStatus(HttpStatus.BAD_REQUEST);
    }

    @Test
    void needsALoggedInPlayer() {
        assertThat(mvc.get().uri("/api/me/card/history?sportCode=FOOTBALL").exchange())
                .hasStatus(HttpStatus.UNAUTHORIZED);
    }

    private MvcTestResult history(String period) {
        return mvc.get().uri("/api/me/card/history?sportCode=FOOTBALL&period=" + period)
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(target))
                .exchange();
    }

    private MvcTestResult matchCard(String playerId, String matchId) {
        return mvc.get().uri("/api/players/" + playerId + "/card?sportCode=FOOTBALL&period=MATCH&matchId=" + matchId)
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(target))
                .exchange();
    }

    private MvcTestResult card(String query) {
        return mvc.get().uri("/api/players/" + target + "/card" + query)
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(target))
                .exchange();
    }

    /** Every radar category at {@code value}, fair play at 8. */
    private static String scores(int value) {
        return """
                {"scores": {"SPEED": %1$d, "TECHNIQUE": %1$d, "PASSING": %1$d, "SHOOTING": %1$d,
                            "DEFENDING": %1$d, "TEAMWORK": %1$d, "FAIR_PLAY": 8}}
                """.formatted(value);
    }

    private static Instant daysAgo(int days) {
        return Instant.now().minus(days, ChronoUnit.DAYS).truncatedTo(ChronoUnit.SECONDS);
    }

    /** RG-04: the target rates two opponents, so the match counts on their card. */
    private void unlock(String matchId) {
        rate(matchId, target, opponents.get(0), HIGH);
        rate(matchId, target, opponents.get(1), HIGH);
    }

    private void rateByThree(String matchId, String scores) {
        teammates.subList(0, 3).forEach(rater -> rate(matchId, rater, target, scores));
    }

    private void rate(String matchId, String raterId, String ratedId, String scores) {
        MvcTestResult result = mvc.put().uri("/api/matches/" + matchId + "/ratings/" + ratedId)
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(raterId))
                .contentType(MediaType.APPLICATION_JSON)
                .content(scores)
                .exchange();
        assertThat(result).hasStatusOk();
    }

    /** A match whose score was entered now, so its rating window is open. */
    private String createMatchWithScore(Instant playedAt, int sideA, int sideB) {
        return createMatchWithScore(playedAt, sideA, sideB, null);
    }

    /** @param targetStats the target's stats, entered before the validation; null for none */
    private String createMatchWithScore(Instant playedAt, int sideA, int sideB, String targetStats) {
        String matchId = createMatch(playedAt);
        MvcTestResult score = mvc.put().uri("/api/matches/" + matchId + "/score")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(teammates.get(0)))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"periods\": [{\"sideA\": %d, \"sideB\": %d}]}".formatted(sideA, sideB))
                .exchange();
        assertThat(score).hasStatusOk();
        if (targetStats != null) {
            assertThat(mvc.put().uri("/api/matches/" + matchId + "/players/" + target + "/stats")
                    .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(teammates.get(0)))
                    .contentType(MediaType.APPLICATION_JSON)
                    .content("{\"stats\": " + targetStats + "}")
                    .exchange()).hasStatusOk();
        }
        // #269: rating opens once the creator validates the match.
        assertThat(mvc.post().uri("/api/matches/" + matchId + "/validation")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(teammates.get(0))).exchange()).hasStatusOk();
        return matchId;
    }

    /** The target and the teammates on side A, the opponents on side B; no score. */
    private String createMatch(Instant playedAt) {
        List<String> sideAPlayers = new ArrayList<>(teammates);
        sideAPlayers.add(target);
        testFriends.befriend(teammates.get(0), sideAPlayers, opponents);
        MvcTestResult created = mvc.post().uri("/api/matches")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(teammates.get(0)))
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"sportCode": "FOOTBALL", "playedAt": "%s",
                         "sideA": {"playerIds": %s}, "sideB": {"playerIds": %s}}
                        """.formatted(playedAt, json(sideAPlayers), json(opponents)))
                .exchange();
        assertThat(created).hasStatus(HttpStatus.CREATED);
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
