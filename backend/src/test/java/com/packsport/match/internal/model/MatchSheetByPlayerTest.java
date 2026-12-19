package com.packsport.match.internal.model;

import com.packsport.match.MatchValidatedException;
import com.packsport.sport.Score;
import com.packsport.sport.Side;
import org.junit.jupiter.api.Test;

import java.time.Duration;
import java.time.Instant;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Stream;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/**
 * #373: the sheet is filled player by player with what is known; players are asked for their own
 * stats, and it stays open during the rating window.
 */
class MatchSheetByPlayerTest {

    private static final UUID CREATOR = UUID.randomUUID();
    private static final UUID REFERENT_B = UUID.randomUUID();
    private static final List<UUID> SIDE_A = Stream.concat(Stream.of(CREATOR), players(4)).toList();
    private static final List<UUID> SIDE_B = Stream.concat(Stream.of(REFERENT_B), players(4)).toList();

    private final Instant now = Instant.now();
    private final Match match = new Match("FOOTBALL", now.minus(Duration.ofHours(2)), null, 5, 0, CREATOR,
            new Lineup(null, SIDE_A), new Lineup(null, SIDE_B, REFERENT_B));
    private final UUID karim = SIDE_A.get(1);

    @Test
    void anUnknownStatIsKeptAndCountsAsZero() {
        match.recordScore(Score.of(3, 2), CREATOR, now);
        UUID theo = SIDE_A.get(2);

        match.recordPlayerStats(karim, unknown("GOALS", "ASSISTS"), CREATOR, now, (score, totals) -> {
        });
        match.recordPlayerStats(theo, Map.of("GOALS", 2), CREATOR, now, (score, totals) -> {
        });

        assertThat(match.statsByPlayer().get(karim)).containsEntry("GOALS", null).containsEntry("ASSISTS", null);
        assertThat(match.statTotals().get(Side.A)).containsEntry("GOALS", 2).containsEntry("ASSISTS", 0);
        // "Je sais plus" is an answer: the side has its stats.
        assertThat(match.hasStats(Side.A)).isTrue();
    }

    @Test
    void theManagerAsksAPlayerUntilTheyDeclare() {
        assertThatThrownBy(() -> match.askStats(karim, CREATOR, Set.of(), now)).hasMessageContaining("score");
        match.recordScore(Score.of(3, 2), CREATOR, now);

        match.askStats(karim, CREATOR, Set.of(), now);
        match.askStats(karim, CREATOR, Set.of(), now.plusSeconds(60));

        assertThat(match.getStatRequests()).hasSize(1);
        assertThat(match.statRequestOf(karim)).get()
                .extracting(StatRequest::getAskedAt).isEqualTo(now.plusSeconds(60));
        assertThat(match.statRequestsWaiting(Side.A)).isEqualTo(1);

        match.declareStats(karim, Map.of("GOALS", 1, "ASSISTS", 1), now);

        assertThat(match.statRequestOf(karim)).isEmpty();
    }

    @Test
    void fillingThePlayerInByHandAnswersTheRequest() {
        match.recordScore(Score.of(3, 2), CREATOR, now);
        match.askStats(karim, CREATOR, Set.of(), now);

        match.recordPlayerStats(karim, unknown("GOALS"), CREATOR, now, (score, totals) -> {
        });

        assertThat(match.getStatRequests()).isEmpty();
    }

    @Test
    void onlyTheManagerOfTheSideAsksAndNeverThemself() {
        match.recordScore(Score.of(3, 2), CREATOR, now);

        assertThatThrownBy(() -> match.askStats(karim, REFERENT_B, Set.of(), now))
                .isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> match.askStats(CREATOR, CREATOR, Set.of(), now))
                .hasMessageContaining("yourself");
        assertThatThrownBy(() -> match.askStats(UUID.randomUUID(), CREATOR, Set.of(), now))
                .hasMessageContaining("did not attend");
    }

    @Test
    void aPlayerDeclaresThatTheyDontRemember() {
        match.recordScore(Score.of(3, 2), CREATOR, now);

        match.declareStats(karim, unknown("GOALS", "ASSISTS"), now);

        assertThat(match.declarationOf(karim)).contains(unknown("GOALS", "ASSISTS"));
        assertThatThrownBy(() -> match.declareStats(karim, Map.of(), now))
                .isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void otherStatsThanTheDeclaredOnesAreACorrectionThePlayerIsToldOf() {
        match.recordScore(Score.of(3, 2), CREATOR, now);
        match.declareStats(karim, Map.of("GOALS", 3, "ASSISTS", 0), now);

        match.recordPlayerStats(karim, Map.of("GOALS", 2, "ASSISTS", 0), CREATOR, now, (score, totals) -> {
        });

        assertThat(match.statCorrectionOf(karim)).get()
                .extracting(StatCorrection::getCorrectedBy).isEqualTo(CREATOR);

        match.seeStatCorrection(karim);

        assertThat(match.statCorrectionOf(karim)).isEmpty();
    }

    @Test
    void acceptingTheDeclarationIsNoCorrection() {
        match.recordScore(Score.of(3, 2), CREATOR, now);
        match.declareStats(karim, Map.of("GOALS", 1), now);

        match.acceptDeclaration(karim, CREATOR, Set.of(), now, (score, totals) -> {
        });

        assertThat(match.getStatCorrections()).isEmpty();
    }

    @Test
    void theStatsStayOpenDuringTheRatingWindowAfterValidation() {
        assertThat(match.areStatsOpen(now)).isFalse();
        match.recordScore(Score.of(3, 2), CREATOR, now);
        assertThat(match.areStatsOpen(now)).isTrue();
        assertThat(match.statsCloseAt(now)).isEmpty();

        match.validate(CREATOR, now);
        Instant closing = now.plus(Match.STATS_DELAY);

        assertThat(match.statsCloseAt(now)).contains(closing);
        match.recordPlayerStats(karim, Map.of("GOALS", 1), CREATOR, closing.minusSeconds(1), (score, totals) -> {
        });
        assertThat(match.areStatsOpen(closing)).isFalse();
        assertThatThrownBy(() -> match.recordPlayerStats(karim, Map.of("GOALS", 2), CREATOR, closing,
                (score, totals) -> {
                })).isInstanceOf(MatchValidatedException.class).hasMessageContaining("rating window");
        assertThatThrownBy(() -> match.askStats(SIDE_A.get(2), CREATOR, Set.of(), closing))
                .isInstanceOf(MatchValidatedException.class);
        // The score itself is still frozen at validation.
        assertThatThrownBy(() -> match.recordScore(Score.of(4, 2), CREATOR, now))
                .isInstanceOf(MatchValidatedException.class);
    }

    @Test
    void aPlayerTakenOutTakesTheirRequestAndCorrectionAlong() {
        match.recordScore(Score.of(3, 2), CREATOR, now);
        UUID bob = SIDE_B.get(1);
        match.declareStats(bob, Map.of("GOALS", 2), now);
        match.recordPlayerStats(bob, Map.of("GOALS", 1), REFERENT_B, now, (score, totals) -> {
        });
        match.askStats(SIDE_B.get(2), REFERENT_B, Set.of(), now);

        match.withdraw(bob, now);
        match.withdraw(SIDE_B.get(2), now);

        assertThat(match.getStatCorrections()).isEmpty();
        assertThat(match.getStatRequests()).isEmpty();
    }

    /** Stats nobody remembers: null values, which Map.of refuses. */
    private static Map<String, Integer> unknown(String... codes) {
        Map<String, Integer> stats = new HashMap<>();
        for (String code : codes) {
            stats.put(code, null);
        }
        return stats;
    }

    private static Stream<UUID> players(int count) {
        return Stream.generate(UUID::randomUUID).limit(count);
    }
}
