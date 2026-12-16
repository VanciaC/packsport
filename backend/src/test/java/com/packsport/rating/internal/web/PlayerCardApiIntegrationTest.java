package com.packsport.rating.internal.web;

import com.jayway.jsonpath.JsonPath;
import com.packsport.TestFriends;
import com.packsport.TestPlayers;
import com.packsport.TestcontainersConfiguration;
import com.packsport.account.internal.service.TokenService;
import com.packsport.player.PlayerDirectory;
import com.packsport.rating.internal.model.CardPeriod;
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
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.within;

/**
 * End-to-end test of US-29: ratings go in through the rating API, the card comes out.
 * Each test is rolled back. Side A is {@code target} plus four teammates who rate them.
 */
@SpringBootTest
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
@Transactional
class PlayerCardApiIntegrationTest {

    @Autowired
    private MockMvcTester mvc;

    @Autowired
    private PlayerDirectory directory;

    @Autowired
    private TokenService tokens;

    @Autowired
    private JdbcTemplate jdbc;

    private static final int SEPTEMBER = 9;

    private TestPlayers testPlayers;
    private TestFriends testFriends;
    private String target;
    private List<String> teammates;
    private List<String> opponents;

    @BeforeEach
    void createPlayers() {
        testPlayers = new TestPlayers(directory, tokens);
        testFriends = new TestFriends(jdbc);
        target = testPlayers.create("Karim");
        teammates = testPlayers.create(4);
        opponents = testPlayers.create(5);
    }

    @Test
    void showsTheCardFromThreeRaters() {
        String match = createMatchWithScore();
        // SPEED 7, 8, 9: median 8. Other radar categories 6, 7, 8: median 7. Fair play 8, 9, 9: median 9.
        rate(match, teammates.get(0), target, scores(7, 6, 8));
        rate(match, teammates.get(1), target, scores(8, 7, 9));
        rate(match, teammates.get(2), target, scores(9, 8, 9));

        MvcTestResult card = card(target);

        assertThat(card).hasStatusOk();
        assertThat(card).bodyJson().extractingPath("$.playerId").isEqualTo(target);
        assertThat(card).bodyJson().extractingPath("$.displayName").isEqualTo("Karim");
        assertThat(card).bodyJson().extractingPath("$.ratedBy").isEqualTo(3);
        assertThat(card).bodyJson().extractingPath("$.matchesRated").isEqualTo(1);
        // Radar order (RG-12), out of 100 and raw.
        assertThat(card).bodyJson().extractingPath("$.categories[*].code").asArray()
                .containsExactly("SPEED", "TECHNIQUE", "PASSING", "SHOOTING", "DEFENDING", "TEAMWORK");
        assertThat(card).bodyJson().extractingPath("$.categories[0].rating").isEqualTo(8.0);
        assertThat(card).bodyJson().extractingPath("$.categories[0].value").isEqualTo(8.0);
        assertThat(card).bodyJson().extractingPath("$.categories[0].raterCount").isEqualTo(3);
        assertThat(card).bodyJson().extractingPath("$.categories[0].shown").isEqualTo(true);
        assertThat(card).bodyJson().extractingPath("$.categories[1].rating").isEqualTo(7.0);
        // RG-11: (8 + 5 × 7) ÷ 6 = 7.1666..., shown as 72.
        assertThat(card).bodyJson().extractingPath("$.overall").isEqualTo(7.2);
        assertThat(card).bodyJson().extractingPath("$.overallValue").asNumber()
                .satisfies(value -> assertThat(value.doubleValue()).isCloseTo(7.1667, within(0.001)));
        // Fair play: median 9, out of 10 like the rest, apart from the radar.
        assertThat(card).bodyJson().extractingPath("$.fairPlay.rating").isEqualTo(9.0);
        assertThat(card).bodyJson().extractingPath("$.fairPlay.value").isEqualTo(9.0);
        assertThat(card).bodyJson().extractingPath("$.fairPlay.shown").isEqualTo(true);
        // US-56 will fill it.
        assertThat(card).bodyJson().extractingPath("$.atout").isNull();
    }

    @Test
    void hidesValuesUnderThreeRaters() {
        String match = createMatchWithScore();
        rate(match, teammates.get(0), target, scores(7, 6, 8));
        rate(match, teammates.get(1), target, scores(8, 7, 9));

        MvcTestResult card = card(target);

        // RG-09: the app shows "not enough ratings yet".
        assertThat(card).bodyJson().extractingPath("$.ratedBy").isEqualTo(2);
        assertThat(card).bodyJson().extractingPath("$.categories[0].shown").isEqualTo(false);
        assertThat(card).bodyJson().extractingPath("$.categories[0].rating").isNull();
        assertThat(card).bodyJson().extractingPath("$.categories[0].value").isNull();
        assertThat(card).bodyJson().extractingPath("$.categories[0].raterCount").isEqualTo(2);
        assertThat(card).bodyJson().extractingPath("$.overall").isNull();
        assertThat(card).bodyJson().extractingPath("$.fairPlay.shown").isEqualTo(false);
        assertThat(card).bodyJson().extractingPath("$.fairPlay.rating").isNull();
    }

    @Test
    void averagesTheMediansOfEachMatch() {
        String first = createMatchWithScore();
        rate(first, teammates.get(0), target, scores(7, 7, 8));
        rate(first, teammates.get(1), target, scores(8, 7, 8));
        rate(first, teammates.get(2), target, scores(9, 7, 8));
        String second = createMatchWithScore();
        rate(second, teammates.get(3), target, scores(6, 7, 8));

        MvcTestResult card = card(target);

        // RG-10: SPEED medians 8 and 6, mean 7. Four distinct raters over two matches.
        assertThat(card).bodyJson().extractingPath("$.categories[0].rating").isEqualTo(7.0);
        assertThat(card).bodyJson().extractingPath("$.ratedBy").isEqualTo(4);
        assertThat(card).bodyJson().extractingPath("$.matchesRated").isEqualTo(2);
    }

    @Test
    void opponentsCountLikeTeammates() {
        String match = createMatchWithScore();
        rate(match, opponents.get(0), target, scores(7, 7, 8));
        rate(match, opponents.get(1), target, scores(7, 7, 8));
        rate(match, teammates.get(0), target, scores(7, 7, 8));

        assertThat(card(target)).bodyJson().extractingPath("$.overall").isEqualTo(7.0);
    }

    @Test
    void selfAssessmentsNeverCount() {
        MvcTestResult assessed = mvc.post().uri("/api/me/self-assessments")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(target))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"sportCode\": \"FOOTBALL\", \"scores\": " + scores(10, 10, 10) + "}")
                .exchange();
        assertThat(assessed).hasStatus(HttpStatus.CREATED);

        MvcTestResult card = card(target);

        // US-04: the card only shows what the others think.
        assertThat(card).bodyJson().extractingPath("$.ratedBy").isEqualTo(0);
        assertThat(card).bodyJson().extractingPath("$.overall").isNull();
        assertThat(card).bodyJson().extractingPath("$.categories[0].raterCount").isEqualTo(0);
    }

    @Test
    void aPlayerWithoutRatingsHasAnEmptyCard() {
        MvcTestResult card = card(target);

        assertThat(card).hasStatusOk();
        assertThat(card).bodyJson().extractingPath("$.ratedBy").isEqualTo(0);
        assertThat(card).bodyJson().extractingPath("$.matchesRated").isEqualTo(0);
        assertThat(card).bodyJson().extractingPath("$.categories").asArray().hasSize(6);
        assertThat(card).bodyJson().extractingPath("$.fairPlay.raterCount").isEqualTo(0);
    }

    @Test
    void guestsHaveACardToo() throws Exception {
        String match = create("""
                {"sportCode": "FOOTBALL", "playedAt": "2026-11-26T19:00:00Z",
                 "sideA": {"playerIds": %s, "guestNames": ["Max"]},
                 "sideB": {"playerIds": %s}}
                """.formatted(json(teammates), json(opponents)));
        putScore(match);
        String guest = guestOnSideA(match);
        rate(match, teammates.get(0), guest, scores(6, 6, 6));
        rate(match, teammates.get(1), guest, scores(6, 6, 6));
        rate(match, teammates.get(2), guest, scores(6, 6, 6));

        MvcTestResult card = card(guest);

        assertThat(card).bodyJson().extractingPath("$.guest").isEqualTo(true);
        assertThat(card).bodyJson().extractingPath("$.overall").isEqualTo(6.0);
        assertThat(card).bodyJson().extractingPath("$.fairPlay.rating").isEqualTo(6.0);
    }

    @Test
    void theDefaultCardCountsEveryMatch() {
        MvcTestResult card = card(target);

        assertThat(card).bodyJson().extractingPath("$.period").isEqualTo("ALL_TIME");
        assertThat(card).bodyJson().extractingPath("$.periodStart").isNull();
    }

    @Test
    void last30DaysOnlyCountsTheRecentMatches() {
        rateByThree(createMatchWithScore(daysAgo(45)), scores(6, 7, 8));
        rateByThree(createMatchWithScore(daysAgo(5)), scores(8, 7, 8));

        MvcTestResult card = card(target, "LAST_30_DAYS");

        // RG-18: only the match of 5 days ago, SPEED median 8.
        assertThat(card).bodyJson().extractingPath("$.period").isEqualTo("LAST_30_DAYS");
        assertThat(card).bodyJson().extractingPath("$.periodStart").isNotNull();
        assertThat(card).bodyJson().extractingPath("$.matchesRated").isEqualTo(1);
        assertThat(card).bodyJson().extractingPath("$.categories[0].rating").isEqualTo(8.0);
    }

    @Test
    void last30DaysIsComparedWithThe30DaysBefore() {
        // Days 61 and more count on neither side, else SPEED would be compared with (2 + 6) ÷ 2 = 4.
        rateByThree(createMatchWithScore(daysAgo(75)), scores(2, 7, 3));
        rateByThree(createMatchWithScore(daysAgo(45)), scores(6, 7, 6));
        rateByThree(createMatchWithScore(daysAgo(5)), scores(8, 7, 9));

        MvcTestResult card = card(target, "LAST_30_DAYS");

        // RG-17: SPEED 6 then 8, TECHNIQUE stayed at 7, fair play 6 then 9.
        assertThat(card).bodyJson().extractingPath("$.categories[0].change").isEqualTo(2.0);
        assertThat(card).bodyJson().extractingPath("$.categories[1].change").isEqualTo(0.0);
        assertThat(card).bodyJson().extractingPath("$.fairPlay.change").isEqualTo(3.0);
        // Overall: (6 + 5 × 7) ÷ 6 = 6.833 then (8 + 5 × 7) ÷ 6 = 7.167, +0.333 shown as +0.3.
        assertThat(card).bodyJson().extractingPath("$.overallChange").isEqualTo(0.3);
    }

    @Test
    void last30DaysHasNoEvolutionWithoutAMatchInThe30DaysBefore() {
        rateByThree(createMatchWithScore(daysAgo(75)), scores(6, 7, 6));
        rateByThree(createMatchWithScore(daysAgo(5)), scores(8, 7, 9));

        MvcTestResult card = card(target, "LAST_30_DAYS");

        assertThat(card).bodyJson().extractingPath("$.categories[0].rating").isEqualTo(8.0);
        assertThat(card).bodyJson().extractingPath("$.categories[0].change").isNull();
        assertThat(card).bodyJson().extractingPath("$.overallChange").isNull();
    }

    @Test
    void theSeasonLeavesOutTheMatchesOfLastSeason() {
        Instant seasonStart = CardPeriod.SEASON.start(Instant.now(), SEPTEMBER).orElseThrow();
        rateByThree(createMatchWithScore(seasonStart.minus(Duration.ofDays(1))), scores(4, 7, 8));
        rateByThree(createMatchWithScore(Instant.now().minus(Duration.ofHours(2))), scores(8, 7, 8));

        MvcTestResult season = card(target, "SEASON");
        MvcTestResult allTime = card(target);

        assertThat(season).bodyJson().extractingPath("$.matchesRated").isEqualTo(1);
        assertThat(season).bodyJson().extractingPath("$.categories[0].rating").isEqualTo(8.0);
        // All time: medians 4 and 8, mean 6.
        assertThat(allTime).bodyJson().extractingPath("$.matchesRated").isEqualTo(2);
        assertThat(allTime).bodyJson().extractingPath("$.categories[0].rating").isEqualTo(6.0);
    }

    @Test
    void eachValueComesWithItsEvolutionOver30Days() {
        rateByThree(createMatchWithScore(daysAgo(45)), scores(6, 7, 6));
        rateByThree(createMatchWithScore(daysAgo(5)), scores(8, 7, 9));

        MvcTestResult card = card(target);

        // RG-17: SPEED was 6 thirty days ago (first match only), is 7 now (medians 6 and 8).
        assertThat(card).bodyJson().extractingPath("$.categories[0].rating").isEqualTo(7.0);
        assertThat(card).bodyJson().extractingPath("$.categories[0].change").isEqualTo(1.0);
        // TECHNIQUE stayed at 7.
        assertThat(card).bodyJson().extractingPath("$.categories[1].change").isEqualTo(0.0);
        // Overall: (6 + 5 × 7) ÷ 6 = 6.833 then (7 + 5 × 7) ÷ 6 = 7, +0.1666 shown as +0.2.
        assertThat(card).bodyJson().extractingPath("$.overallChange").isEqualTo(0.2);
        // Fair play: 6, then (6 + 9) ÷ 2 = 7.5.
        assertThat(card).bodyJson().extractingPath("$.fairPlay.change").isEqualTo(1.5);
    }

    @Test
    void aValueThatJustAppearedHasNoEvolution() {
        rateByThree(createMatchWithScore(daysAgo(5)), scores(8, 7, 9));

        MvcTestResult card = card(target);

        assertThat(card).bodyJson().extractingPath("$.categories[0].rating").isEqualTo(8.0);
        assertThat(card).bodyJson().extractingPath("$.categories[0].change").isNull();
        assertThat(card).bodyJson().extractingPath("$.overallChange").isNull();
    }

    @Test
    void lastMatchOnlyCountsTheLatestMatchPlayed() {
        Instant recent = daysAgo(5);
        // Created first but played last: "last" follows the date played, not the creation order.
        rateByThree(createMatchWithScore(recent), scores(8, 7, 9));
        rateByThree(createMatchWithScore(daysAgo(45)), scores(6, 7, 6));

        MvcTestResult card = card(target, "LAST_MATCH");

        assertThat(card).bodyJson().extractingPath("$.period").isEqualTo("LAST_MATCH");
        assertThat(card).bodyJson().extractingPath("$.matchesRated").isEqualTo(1);
        assertThat(card).bodyJson().extractingPath("$.periodStart").asString()
                .satisfies(start -> assertThat(Instant.parse(start)).isCloseTo(recent, within(1, ChronoUnit.MILLIS)));
        assertThat(card).bodyJson().extractingPath("$.categories[0].rating").isEqualTo(8.0);
        // Compared with the match before: SPEED 6 then 8, fair play 6 then 9.
        assertThat(card).bodyJson().extractingPath("$.categories[0].change").isEqualTo(2.0);
        assertThat(card).bodyJson().extractingPath("$.categories[1].change").isEqualTo(0.0);
        assertThat(card).bodyJson().extractingPath("$.fairPlay.change").isEqualTo(3.0);
        // Overall: (6 + 5 × 7) ÷ 6 = 6.833 then (8 + 5 × 7) ÷ 6 = 7.167, +0.333 shown as +0.3.
        assertThat(card).bodyJson().extractingPath("$.overallChange").isEqualTo(0.3);
    }

    @Test
    void aSingleRatedMatchHasNothingToCompareWith() {
        rateByThree(createMatchWithScore(daysAgo(5)), scores(8, 7, 9));

        MvcTestResult card = card(target, "LAST_MATCH");

        assertThat(card).bodyJson().extractingPath("$.categories[0].rating").isEqualTo(8.0);
        assertThat(card).bodyJson().extractingPath("$.categories[0].change").isNull();
    }

    @Test
    void lastMatchWithoutRatingsIsAnEmptyCard() {
        MvcTestResult card = card(target, "LAST_MATCH");

        assertThat(card).hasStatusOk();
        assertThat(card).bodyJson().extractingPath("$.matchesRated").isEqualTo(0);
        assertThat(card).bodyJson().extractingPath("$.periodStart").isNull();
        assertThat(card).bodyJson().extractingPath("$.overall").isNull();
    }

    @Test
    void goalsAndAssistsAddUpOverThePeriod() {
        // The stats before the validation (#269), which the first rating brings here.
        String recent = createLockedMatch(daysAgo(5));
        String old = createLockedMatch(daysAgo(45));
        putStats(recent, "{\"GOALS\": 2, \"ASSISTS\": 1}");
        putStats(old, "{\"GOALS\": 1}");
        unlock(recent);
        unlock(old);
        rateByThree(recent, scores(8, 7, 9));
        rateByThree(old, scores(6, 7, 6));

        MvcTestResult all = card(target, "ALL_TIME");
        assertThat(all).bodyJson().extractingPath("$.matchesPlayed").isEqualTo(2);
        assertThat(all).bodyJson().extractingPath("$.stats[*].code").asArray().containsExactly("GOALS", "ASSISTS");
        assertThat(all).bodyJson().extractingPath("$.stats[*].total").asArray().containsExactly(3, 1);

        MvcTestResult month = card(target, "LAST_30_DAYS");
        assertThat(month).bodyJson().extractingPath("$.matchesPlayed").isEqualTo(1);
        assertThat(month).bodyJson().extractingPath("$.stats[*].total").asArray().containsExactly(2, 1);

        MvcTestResult last = card(target, "LAST_MATCH");
        assertThat(last).bodyJson().extractingPath("$.stats[*].total").asArray().containsExactly(2, 1);
    }

    @Test
    void theOwnCardComparesItsStatsWithTheMatchesOfTheEvolution() {
        // US-36: the same window as the evolution (RG-17).
        String recent = createLockedMatch(daysAgo(5));
        String month = createLockedMatch(daysAgo(45));
        String older = createLockedMatch(daysAgo(75));
        putStats(recent, "{\"GOALS\": 3}");
        putStats(month, "{\"GOALS\": 1, \"ASSISTS\": 2}");
        putStats(older, "{\"GOALS\": 2}");
        for (String match : List.of(recent, month, older)) {
            unlock(match);
            rateByThree(match, scores(7, 7, 7));
        }

        // Against days 31 to 60: the match of 45 days ago only.
        MvcTestResult last30Days = ownCard("LAST_30_DAYS");
        assertThat(last30Days).bodyJson().extractingPath("$.earlier.matchesPlayed").isEqualTo(1);
        assertThat(last30Days).bodyJson().extractingPath("$.earlier.stats[*].code").asArray()
                .containsExactly("GOALS", "ASSISTS");
        assertThat(last30Days).bodyJson().extractingPath("$.earlier.stats[*].total").asArray().containsExactly(1, 2);
        assertThat(last30Days).bodyJson().extractingPath("$.earlier.manOfTheMatch").isEqualTo(0);

        // Against the card of 30 days ago: every match played before then.
        MvcTestResult all = ownCard("ALL_TIME");
        assertThat(all).bodyJson().extractingPath("$.earlier.matchesPlayed").isEqualTo(2);
        assertThat(all).bodyJson().extractingPath("$.earlier.stats[*].total").asArray().containsExactly(3, 2);

        // One match is compared with the match before, through its ratings only.
        assertThat(ownCard("LAST_MATCH")).bodyJson().extractingPath("$.earlier").isNull();
    }

    @Test
    void onlyThePlayerGetsTheStatsTheirCardIsComparedWith() {
        String match = createLockedMatch(daysAgo(45));
        unlock(match);
        rateByThree(match, scores(7, 7, 7));

        assertThat(card(target, "ALL_TIME")).bodyJson().extractingPath("$.earlier").isNull();
    }

    @Test
    void aMatchPlayedButNotRatedStillCountsAsPlayed() {
        createMatchWithScore(daysAgo(3));

        MvcTestResult card = card(target);

        assertThat(card).bodyJson().extractingPath("$.matchesPlayed").isEqualTo(1);
        assertThat(card).bodyJson().extractingPath("$.matchesRated").isEqualTo(0);
        assertThat(card).bodyJson().extractingPath("$.stats[*].total").asArray().containsExactly(0, 0);
    }

    @Test
    void theRecordCountsWinsDrawsAndLosses() {
        createMatchWithScore(daysAgo(10));
        // The score changes before the validation (#269), which the first rating brings here.
        String draw = createLockedMatch(daysAgo(5));
        MvcTestResult drawn = mvc.put().uri("/api/matches/" + draw + "/score")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(teammates.get(0)))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"periods\": [{\"sideA\": 1, \"sideB\": 1}]}")
                .exchange();
        assertThat(drawn).hasStatusOk();
        unlock(draw);
        // Played but no score yet: in no column.
        create("""
                {"sportCode": "FOOTBALL", "playedAt": "%s",
                 "sideA": {"playerIds": %s}, "sideB": {"playerIds": %s}}
                """.formatted(daysAgo(2), json(withTarget()), json(opponents)));

        MvcTestResult card = card(target);

        assertThat(card).bodyJson().extractingPath("$.matchesPlayed").isEqualTo(3);
        assertThat(card).bodyJson().extractingPath("$.record.wins").isEqualTo(1);
        assertThat(card).bodyJson().extractingPath("$.record.draws").isEqualTo(1);
        assertThat(card).bodyJson().extractingPath("$.record.losses").isEqualTo(0);
    }

    @Test
    void aMatchStaysLockedUntilThePlayerRatesTwoPlayers() {
        String match = createLockedMatch(daysAgo(1));
        rateByThree(match, scores(8, 8, 8));

        // RG-04: three teammates rated the target, but the target rated nobody yet.
        MvcTestResult locked = ownCard("ALL_TIME");
        assertThat(locked).bodyJson().extractingPath("$.ratedBy").isEqualTo(0);
        assertThat(locked).bodyJson().extractingPath("$.matchesRated").isEqualTo(0);
        assertThat(locked).bodyJson().extractingPath("$.categories[0].shown").isEqualTo(false);
        assertThat(locked).bodyJson().extractingPath("$.lockedMatch.matchId").isEqualTo(match);
        assertThat(locked).bodyJson().extractingPath("$.lockedMatch.rated").isEqualTo(0);
        assertThat(locked).bodyJson().extractingPath("$.lockedMatch.required").isEqualTo(2);
        assertThat(locked).bodyJson().extractingPath("$.lockedMatch.closesAt").isNotNull();

        rate(match, target, opponents.get(0), scores(6, 6, 6));
        MvcTestResult oneRated = ownCard("ALL_TIME");
        assertThat(oneRated).bodyJson().extractingPath("$.lockedMatch.rated").isEqualTo(1);
        assertThat(oneRated).bodyJson().extractingPath("$.categories[0].shown").isEqualTo(false);

        rate(match, target, opponents.get(1), scores(6, 6, 6));
        MvcTestResult unlocked = ownCard("ALL_TIME");
        assertThat(unlocked).bodyJson().extractingPath("$.lockedMatch").isNull();
        assertThat(unlocked).bodyJson().extractingPath("$.ratedBy").isEqualTo(3);
        assertThat(unlocked).bodyJson().extractingPath("$.categories[0].rating").isEqualTo(8.0);
    }

    /** US-73 (#331): the small card of a list says the same rating as the card, locked match included. */
    @Test
    void aMiniCardHasTheRatingOfTheCard() {
        rateByThree(createMatchWithScore(daysAgo(40)), scores(6, 7, 8));
        assertThat(miniCards(List.of(target))).bodyJson().extractingPath("$[0].overallValue")
                .isEqualTo(overallOf(target));

        // RG-04: a better match the target has not rated in yet changes neither.
        String locked = createLockedMatch(daysAgo(1));
        rateByThree(locked, scores(10, 10, 10));
        Double before = overallOf(target);
        assertThat(before).isLessThan(7);
        assertThat(miniCards(List.of(target))).bodyJson().extractingPath("$[0].overallValue").isEqualTo(before);

        unlock(locked);
        assertThat(overallOf(target)).isGreaterThan(before);
        assertThat(miniCards(List.of(target))).bodyJson().extractingPath("$[0].overallValue")
                .isEqualTo(overallOf(target));
    }

    @Test
    void miniCardsComeInTheOrderAskedWithTheirLookAndTitleButNoneForAGuest() {
        String guest = directory.registerGuest("Tonton").toString();
        jdbc.update("""
                INSERT INTO player_badge (id, player_id, sport_code, code, level, unlocked_at)
                VALUES (gen_random_uuid(), ?, 'FOOTBALL', 'MATCHES', 3, now())
                """, UUID.fromString(target));
        put(target, "/api/me/card-look/FOOTBALL",
                "{\"background\": \"CLASSIC\", \"frame\": \"GOLD\", \"accent\": \"CLASSIC\"}");
        put(target, "/api/me/atouts/FOOTBALL", "{\"atoutCode\": \"badge:MATCHES\"}");
        put(opponents.get(0), "/api/me/atouts/FOOTBALL", "{\"atoutCode\": \"WALL\"}");

        MvcTestResult cards = miniCards(List.of(opponents.get(0), guest, target, UUID.randomUUID().toString()));

        assertThat(cards).hasStatusOk();
        assertThat(cards).bodyJson().extractingPath("$[*].playerId").asArray()
                .containsExactly(opponents.get(0), target);
        assertThat(cards).bodyJson().extractingPath("$[0].look.frame").isEqualTo("CLASSIC");
        assertThat(cards).bodyJson().extractingPath("$[0].atoutCode").isEqualTo("WALL");
        assertThat(cards).bodyJson().extractingPath("$[0].atoutFamily").isNull();
        assertThat(cards).bodyJson().extractingPath("$[0].overallValue").isNull();
        assertThat(cards).bodyJson().extractingPath("$[1].look.frame").isEqualTo("GOLD");
        assertThat(cards).bodyJson().extractingPath("$[1].atoutCode").isEqualTo("badge:MATCHES");
        assertThat(cards).bodyJson().extractingPath("$[1].atoutTier").isEqualTo("GOLD");
        assertThat(cards).bodyJson().extractingPath("$[1].displayName").isEqualTo("Karim");
    }

    @Test
    void tooManyMiniCardsOrAnUnknownSportAreRefused() {
        assertThat(miniCards(Collections.nCopies(51, target))).hasStatus(HttpStatus.BAD_REQUEST);
        assertThat(mvc.get().uri("/api/players/mini-cards?sportCode=CHESS&ids=" + target)
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(target)).exchange())
                .hasStatus(HttpStatus.BAD_REQUEST);
        assertThat(mvc.get().uri("/api/players/mini-cards?sportCode=FOOTBALL&ids=" + target).exchange())
                .hasStatus(HttpStatus.UNAUTHORIZED);
    }

    @Test
    void aSkippedPlayerDoesNotCountAsRated() {
        String match = createLockedMatch(daysAgo(1));
        rateByThree(match, scores(8, 8, 8));
        rate(match, target, opponents.get(0), scores(6, 6, 6));
        // "Pas assez vu" (US-21) is not a rating.
        MvcTestResult skipped = mvc.put().uri("/api/matches/" + match + "/ratings/" + teammates.get(1) + "/skip")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(target))
                .exchange();
        assertThat(skipped).hasStatus(HttpStatus.NO_CONTENT);

        MvcTestResult card = ownCard("ALL_TIME");

        assertThat(card).bodyJson().extractingPath("$.lockedMatch.rated").isEqualTo(1);
        assertThat(card).bodyJson().extractingPath("$.categories[0].shown").isEqualTo(false);
    }

    @Test
    void aLockedMatchCountsInNoPeriodAndTheLastMatchStaysTheUnlockedOne() {
        String earlier = createMatchWithScore(daysAgo(5));
        rateByThree(earlier, scores(6, 6, 6));
        String latest = createLockedMatch(daysAgo(1));
        rateByThree(latest, scores(9, 9, 9));

        // No total gives the 9 away before the target has rated in the latest match.
        for (String period : List.of("ALL_TIME", "SEASON", "LAST_30_DAYS", "LAST_MATCH")) {
            MvcTestResult card = ownCard(period);
            assertThat(card).bodyJson().extractingPath("$.matchesRated").isEqualTo(1);
            assertThat(card).bodyJson().extractingPath("$.categories[0].rating").isEqualTo(6.0);
            assertThat(card).bodyJson().extractingPath("$.lockedMatch.matchId").isEqualTo(latest);
        }
    }

    @Test
    void theMatchCountsOnceTheWindowCloses() {
        String match = createLockedMatch(daysAgo(4));
        rateByThree(match, scores(8, 8, 8));
        // The target never rated; the 72 hours are over.
        jdbc.update("UPDATE match SET score_entered_at = now() - INTERVAL '73 hours', validated_at = now() - INTERVAL '73 hours' WHERE id = ?",
                UUID.fromString(match));

        MvcTestResult card = ownCard("ALL_TIME");

        assertThat(card).bodyJson().extractingPath("$.lockedMatch").isNull();
        assertThat(card).bodyJson().extractingPath("$.categories[0].rating").isEqualTo(8.0);
    }

    @Test
    void onlyThePlayerSeesWhyTheCardIsLocked() {
        String match = createLockedMatch(daysAgo(1));
        rateByThree(match, scores(8, 8, 8));

        // A teammate looks at the target's card: the match is left out for them too.
        MvcTestResult card = card(target);

        assertThat(card).bodyJson().extractingPath("$.lockedMatch").isNull();
        assertThat(card).bodyJson().extractingPath("$.categories[0].shown").isEqualTo(false);
    }

    @Test
    void anUnknownPeriodIsRejected() {
        assertThat(card(target, "LAST_WEEK")).hasStatus(HttpStatus.BAD_REQUEST);
    }

    @Test
    void unknownPlayerIsNotFound() {
        assertThat(card(UUID.randomUUID().toString())).hasStatus(HttpStatus.NOT_FOUND);
    }

    @Test
    void unknownSportIsRejected() {
        MvcTestResult result = mvc.get().uri("/api/players/" + target + "/card?sportCode=CURLING")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(target))
                .exchange();

        assertThat(result).hasStatus(HttpStatus.BAD_REQUEST);
    }

    @Test
    void needsALoggedInPlayer() {
        assertThat(mvc.get().uri("/api/players/" + target + "/card?sportCode=FOOTBALL").exchange())
                .hasStatus(HttpStatus.UNAUTHORIZED);
    }

    /**
     * Every football category: {@code speed} for SPEED, {@code others} for the five other radar
     * categories, {@code fairPlay} for FAIR_PLAY.
     */
    private static String scores(int speed, int others, int fairPlay) {
        return """
                {"SPEED": %d, "TECHNIQUE": %d, "PASSING": %d, "SHOOTING": %d, "DEFENDING": %d,
                 "TEAMWORK": %d, "FAIR_PLAY": %d}
                """.formatted(speed, others, others, others, others, others, fairPlay);
    }

    private MvcTestResult miniCards(List<String> ids) {
        return mvc.get().uri("/api/players/mini-cards?sportCode=FOOTBALL&ids=" + String.join(",", ids))
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(teammates.get(0)))
                .exchange();
    }

    private Double overallOf(String playerId) {
        try {
            return JsonPath.read(card(playerId).getResponse().getContentAsString(), "$.overallValue");
        } catch (Exception e) {
            throw new IllegalStateException(e);
        }
    }

    private void put(String player, String uri, String body) {
        assertThat(mvc.put().uri(uri)
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(player))
                .contentType(MediaType.APPLICATION_JSON)
                .content(body)
                .exchange()).hasStatus(HttpStatus.NO_CONTENT);
    }

    private MvcTestResult card(String playerId) {
        // Any logged-in player can see a card: a teammate looks at it here.
        return mvc.get().uri("/api/players/" + playerId + "/card?sportCode=FOOTBALL")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(teammates.get(0)))
                .exchange();
    }

    private MvcTestResult card(String playerId, String period) {
        return mvc.get().uri("/api/players/" + playerId + "/card?sportCode=FOOTBALL&period=" + period)
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(teammates.get(0)))
                .exchange();
    }

    /** The target looks at their own card. */
    private MvcTestResult ownCard(String period) {
        return mvc.get().uri("/api/players/" + target + "/card?sportCode=FOOTBALL&period=" + period)
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(target))
                .exchange();
    }

    /** Three teammates give the target the same scores in this match. */
    private void rateByThree(String matchId, String scores) {
        teammates.subList(0, 3).forEach(rater -> rate(matchId, rater, target, scores));
    }

    /** Dated from now, so the periods hold whenever the test runs. */
    private static Instant daysAgo(int days) {
        return Instant.now().minus(Duration.ofDays(days));
    }

    private void rate(String matchId, String raterId, String ratedId, String scores) {
        validate(matchId);
        MvcTestResult result = mvc.put().uri("/api/matches/" + matchId + "/ratings/" + ratedId)
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(raterId))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"scores\": " + scores + "}")
                .exchange();
        assertThat(result).hasStatusOk();
    }

    private String createMatchWithScore() {
        return createMatchWithScore(Instant.parse("2026-11-26T19:00:00Z"));
    }

    /** A match the target has already unlocked (RG-04), so its ratings show on the card. */
    private String createMatchWithScore(Instant playedAt) {
        String match = createLockedMatch(playedAt);
        unlock(match);
        return match;
    }

    /** A match with a score, its window open, in which the target has rated nobody yet. */
    private String createLockedMatch(Instant playedAt) {
        List<String> sideA = new ArrayList<>(teammates);
        sideA.add(target);
        String match = create("""
                {"sportCode": "FOOTBALL", "playedAt": "%s",
                 "sideA": {"playerIds": %s}, "sideB": {"playerIds": %s}}
                """.formatted(playedAt, json(sideA), json(opponents)));
        putScore(match);
        return match;
    }

    /** RG-04: the target rates two players, whose own cards these tests never read. */
    private void unlock(String matchId) {
        rate(matchId, target, teammates.get(3), scores(6, 6, 6));
        rate(matchId, target, opponents.get(4), scores(6, 6, 6));
    }

    /** Created by the first teammate, who then manages both sides. */
    private String create(String body) {
        testFriends.befriend(teammates.get(0), List.of(target), teammates, opponents);
        MvcTestResult created = mvc.post().uri("/api/matches")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(teammates.get(0)))
                .contentType(MediaType.APPLICATION_JSON)
                .content(body)
                .exchange();
        assertThat(created).hasStatus(HttpStatus.CREATED);
        try {
            return JsonPath.read(created.getResponse().getContentAsString(), "$.id");
        } catch (Exception e) {
            throw new IllegalStateException(e);
        }
    }

    /** The target's stats in a match, entered by the first teammate, who manages both sides. */
    private void putStats(String matchId, String stats) {
        MvcTestResult result = mvc.put().uri("/api/matches/" + matchId + "/players/" + target + "/stats")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(teammates.get(0)))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"stats\": " + stats + "}")
                .exchange();
        assertThat(result).hasStatusOk();
    }

    private List<String> withTarget() {
        List<String> sideA = new ArrayList<>(teammates);
        sideA.add(target);
        return sideA;
    }

    private void putScore(String matchId) {
        MvcTestResult result = mvc.put().uri("/api/matches/" + matchId + "/score")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(teammates.get(0)))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"periods\": [{\"sideA\": 3, \"sideB\": 2}]}")
                .exchange();
        assertThat(result).hasStatusOk();
    }

    /**
     * #269: rating opens once the creator validates the match, after the score and the stats.
     * Called before each rating: validating twice is refused (409), which is fine here.
     */
    private void validate(String matchId) {
        MvcTestResult validated = mvc.post().uri("/api/matches/" + matchId + "/validation")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(teammates.get(0))).exchange();
        assertThat(validated.getResponse().getStatus()).isIn(200, 409);
    }

    private String guestOnSideA(String matchId) throws Exception {
        MvcTestResult match = mvc.get().uri("/api/matches/" + matchId)
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(teammates.get(0)))
                .exchange();
        List<String> sideA = JsonPath.read(match.getResponse().getContentAsString(), "$.sideA.playerIds");
        return sideA.stream().filter(id -> !teammates.contains(id)).findFirst().orElseThrow();
    }

    private static String json(List<String> ids) {
        return ids.stream().map(id -> "\"" + id + "\"").collect(Collectors.joining(", ", "[", "]"));
    }
}
