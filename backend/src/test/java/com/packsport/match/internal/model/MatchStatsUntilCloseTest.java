package com.packsport.match.internal.model;

import com.packsport.match.MatchValidatedException;
import com.packsport.sport.Score;
import com.packsport.sport.Side;
import org.junit.jupiter.api.Test;

import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.function.BiConsumer;
import java.util.stream.Stream;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/**
 * #396: validating the score opens rating at once and leaves the stats open until the match
 * closes: the end of the rating window, or everyone having rated, once no player's answer waits.
 */
class MatchStatsUntilCloseTest {

    private static final UUID CREATOR = UUID.randomUUID();
    private static final UUID REFERENT_B = UUID.randomUUID();
    private static final List<UUID> SIDE_A = Stream.concat(Stream.of(CREATOR), players(4)).toList();
    private static final List<UUID> SIDE_B = Stream.concat(Stream.of(REFERENT_B), players(4)).toList();
    private static final BiConsumer<Score, Map<Side, Map<String, Integer>>> ANY_TOTALS = (score, totals) -> {
    };

    private final Instant now = Instant.now();
    private final Match match = new Match("FOOTBALL", now.minus(Duration.ofHours(2)), null, 5, 0, CREATOR,
            new Lineup(null, SIDE_A), new Lineup(null, SIDE_B, REFERENT_B));
    private final UUID karim = SIDE_A.get(1);
    private final UUID farid = SIDE_A.get(2);

    @Test
    void faridDeclaresHisGoalsAfterValidationWithoutHoldingRatingBack() {
        match.recordScore(Score.of(3, 2), CREATOR, now);
        match.recordPlayerStats(karim, Map.of("GOALS", 1), CREATOR, now, ANY_TOTALS);

        // Validated with one goal out of three: rating opens at once.
        match.validate(CREATOR, now);
        assertThat(match.ratingOpensAt(now)).contains(now);
        assertThat(match.areStatsOpen(now.plusSeconds(60))).isTrue();

        match.declareStats(farid, Map.of("GOALS", 2), now.plusSeconds(60));
        match.acceptDeclaration(farid, CREATOR, Set.of(), now.plusSeconds(120), ANY_TOTALS);

        assertThat(match.statTotals().get(Side.A)).containsEntry("GOALS", 3);
    }

    @Test
    void theStatsCloseWithAnEarlyRatingClosureWhenNothingWaits() {
        validated();
        Instant closed = now.plusSeconds(600);

        match.noteRatingClosed(closed);

        assertThat(match.areStatsOpen(closed)).isFalse();
        assertThatThrownBy(() -> match.recordPlayerStats(karim, Map.of("GOALS", 1), CREATOR, closed, ANY_TOTALS))
                .isInstanceOf(MatchValidatedException.class).hasMessageContaining("Everyone has rated");
        assertThatThrownBy(() -> match.declareStats(farid, Map.of("GOALS", 1), closed))
                .isInstanceOf(MatchValidatedException.class);
        assertThatThrownBy(() -> match.askStats(farid, CREATOR, Set.of(), closed))
                .isInstanceOf(MatchValidatedException.class);
    }

    @Test
    void aDeclarationWaitingKeepsTheStatsOpenUntilTheManagerAnswers() {
        validated();
        match.declareStats(farid, Map.of("GOALS", 2), now.plusSeconds(60));
        Instant closed = now.plusSeconds(600);

        match.noteRatingClosed(closed);

        assertThat(match.areStatsOpen(closed)).isTrue();
        match.acceptDeclaration(farid, CREATOR, Set.of(), closed.plusSeconds(60), ANY_TOTALS);
        assertThat(match.statsByPlayer().get(farid)).containsEntry("GOALS", 2);
        // Answered: nothing waits any more, the stats close.
        assertThat(match.areStatsOpen(closed.plusSeconds(60))).isFalse();
    }

    @Test
    void aRequestWaitingKeepsTheStatsOpenUntilThePlayerAnswers() {
        validated();
        match.askStats(farid, CREATOR, Set.of(), now.plusSeconds(60));
        Instant closed = now.plusSeconds(600);

        match.noteRatingClosed(closed);

        assertThat(match.areStatsOpen(closed)).isTrue();
        match.declareStats(farid, Map.of("GOALS", 1), closed.plusSeconds(60));
        // The declaration now waits for the manager.
        assertThat(match.areStatsOpen(closed.plusSeconds(60))).isTrue();
        match.declineDeclaration(farid, CREATOR, Set.of(), closed.plusSeconds(120));
        assertThat(match.areStatsOpen(closed.plusSeconds(120))).isFalse();
    }

    @Test
    void aWaitingAnswerNeverKeepsTheStatsOpenPastTheRatingWindow() {
        validated();
        match.declareStats(farid, Map.of("GOALS", 2), now.plusSeconds(60));
        match.noteRatingClosed(now.plusSeconds(600));
        Instant windowEnd = now.plus(Match.STATS_DELAY);

        assertThat(match.areStatsOpen(windowEnd.minusSeconds(1))).isTrue();
        assertThat(match.areStatsOpen(windowEnd)).isFalse();
        assertThatThrownBy(() -> match.acceptDeclaration(farid, CREATOR, Set.of(), windowEnd, ANY_TOTALS))
                .isInstanceOf(MatchValidatedException.class).hasMessageContaining("rating window");
    }

    private void validated() {
        match.recordScore(Score.of(3, 2), CREATOR, now);
        match.validate(CREATOR, now);
    }

    private static Stream<UUID> players(int count) {
        return Stream.generate(UUID::randomUUID).limit(count);
    }
}
