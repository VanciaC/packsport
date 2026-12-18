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
 * End-to-end test of US-59 (#188): ratings reach the card, the news says so until the player
 * looks at it. Side A is {@code target} plus four teammates who rate them. Each test is rolled back.
 */
@SpringBootTest
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
@Transactional
class CardNewsApiIntegrationTest {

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
    void nothingIsNewWithoutRatings() {
        assertNews(0, false);
    }

    @Test
    void aNewMatchCardStaysNewUntilThePlayerLooksAtIt() {
        String match = createMatchWithScore("2026-11-26T19:00:00Z");
        unlock(match);
        rateByThree(match);

        // Never looked: every rating is news, and the match card is new.
        assertNews(3, true);

        assertThat(seen()).hasStatus(HttpStatus.NO_CONTENT);
        assertNews(0, false);

        // One more teammate rates: news again, but the same match card.
        rate(match, teammates.get(3), target);
        assertNews(1, false);
    }

    @Test
    void anotherMatchMakesANewMatchCard() {
        String first = createMatchWithScore("2026-11-19T19:00:00Z");
        unlock(first);
        rateByThree(first);
        seen();

        String second = createMatchWithScore("2026-11-26T19:00:00Z");
        unlock(second);
        rateByThree(second);

        assertNews(3, true);
    }

    @Test
    void aMatchShortOfRatersIsNoNewCardYet() {
        String match = createMatchWithScore("2026-11-26T19:00:00Z");
        unlock(match);

        // #342: a signed rating counts at once (RG-05 only withholds a lone anonymous one), but
        // one rater shows no category (RG-09): nothing to reveal.
        rate(match, teammates.get(0), target, true);
        assertNews(1, false);

        rate(match, teammates.get(1), target, true);
        assertNews(2, false);

        // The third rater shows every category, so the overall rating: now a card to reveal.
        rate(match, teammates.get(2), target, true);
        assertNews(3, true);
    }

    @Test
    void aNewerMatchShortOfRatersRevealsNothing() {
        String first = createMatchWithScore("2026-11-19T19:00:00Z");
        unlock(first);
        rateByThree(first);
        seen();

        String second = createMatchWithScore("2026-11-26T19:00:00Z");
        unlock(second);
        rate(second, teammates.get(0), target, true);

        // #342: "Dernier match" shows the second match, without a rating yet: no ceremony.
        assertNews(1, false);
        seen();
        assertNews(0, false);

        rate(second, teammates.get(1), target, true);
        rate(second, teammates.get(2), target, true);
        assertNews(2, true);
    }

    @Test
    void ratingsOfALockedMatchBecomeNewsWhenItUnlocks() {
        String match = createMatchWithScore("2026-11-26T19:00:00Z");
        rateByThree(match);
        // RG-04: the target rated nobody, the card counts nothing yet.
        assertNews(0, false);
        seen();

        unlock(match);

        // Given before the last look, but counted only now: still news.
        assertNews(3, true);
    }

    @Test
    void anUnknownSportIsRejected() {
        MvcTestResult news = mvc.get().uri("/api/me/card/news?sportCode=CURLING")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(target))
                .exchange();

        assertThat(news).hasStatus(HttpStatus.BAD_REQUEST);
    }

    @Test
    void needsALoggedInPlayer() {
        assertThat(mvc.get().uri("/api/me/card/news?sportCode=FOOTBALL").exchange())
                .hasStatus(HttpStatus.UNAUTHORIZED);
        assertThat(mvc.put().uri("/api/me/card/seen?sportCode=FOOTBALL").exchange())
                .hasStatus(HttpStatus.UNAUTHORIZED);
    }

    private void assertNews(int newRatings, boolean newMatchCard) {
        MvcTestResult news = mvc.get().uri("/api/me/card/news?sportCode=FOOTBALL")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(target))
                .exchange();
        assertThat(news).hasStatusOk();
        assertThat(news).bodyJson().extractingPath("$.newRatings").isEqualTo(newRatings);
        assertThat(news).bodyJson().extractingPath("$.newMatchCard").isEqualTo(newMatchCard);
    }

    private MvcTestResult seen() {
        return mvc.put().uri("/api/me/card/seen?sportCode=FOOTBALL")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(target))
                .exchange();
    }

    /** RG-04: the target rates two opponents, so the match counts on their card. */
    private void unlock(String matchId) {
        rate(matchId, target, opponents.get(0));
        rate(matchId, target, opponents.get(1));
    }

    private void rateByThree(String matchId) {
        teammates.subList(0, 3).forEach(rater -> rate(matchId, rater, target));
    }

    private void rate(String matchId, String raterId, String ratedId) {
        rate(matchId, raterId, ratedId, false);
    }

    /** @param signed US-58: a signed rating counts alone, an anonymous one waits for another (RG-05) */
    private void rate(String matchId, String raterId, String ratedId, boolean signed) {
        MvcTestResult result = mvc.put().uri("/api/matches/" + matchId + "/ratings/" + ratedId)
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(raterId))
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"scores": {"SPEED": 7, "TECHNIQUE": 7, "PASSING": 7, "SHOOTING": 7,
                                    "DEFENDING": 7, "TEAMWORK": 7, "FAIR_PLAY": 8}, "signed": %s}
                        """.formatted(signed))
                .exchange();
        assertThat(result).hasStatusOk();
    }

    private String createMatchWithScore(String playedAt) {
        List<String> sideA = new ArrayList<>(teammates);
        sideA.add(target);
        testFriends.befriend(teammates.get(0), sideA, opponents);
        MvcTestResult created = mvc.post().uri("/api/matches")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(teammates.get(0)))
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"sportCode": "FOOTBALL", "playedAt": "%s",
                         "sideA": {"playerIds": %s}, "sideB": {"playerIds": %s}}
                        """.formatted(playedAt, json(sideA), json(opponents)))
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
