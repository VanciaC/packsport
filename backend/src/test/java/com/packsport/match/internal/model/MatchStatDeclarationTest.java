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
import java.util.stream.Stream;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/** #350: players declare their own stats; the manager of their side accepts or turns them down. */
class MatchStatDeclarationTest {

    private static final UUID CREATOR = UUID.randomUUID();
    private static final UUID REFERENT_B = UUID.randomUUID();
    private static final List<UUID> SIDE_A = Stream.concat(Stream.of(CREATOR), players(4)).toList();
    private static final List<UUID> SIDE_B = Stream.concat(Stream.of(REFERENT_B), players(4)).toList();

    private final Instant now = Instant.now();
    private final Match match = new Match("FOOTBALL", now.minus(Duration.ofHours(2)), null, 5, 0, CREATOR,
            new Lineup(null, SIDE_A), new Lineup(null, SIDE_B, REFERENT_B));

    @Test
    void aDeclarationCountsOnlyOnceAccepted() {
        match.recordScore(Score.of(3, 2), CREATOR, now);
        UUID bob = SIDE_B.get(1);

        match.declareStats(bob, Map.of("GOALS", 2), now);

        assertThat(match.declarationOf(bob)).contains(Map.of("GOALS", 2));
        assertThat(match.statsByPlayer()).isEmpty();
        assertThat(match.declarationsWaiting(Side.B)).isEqualTo(1);
        assertThat(match.declarationsWaiting(Side.A)).isZero();

        match.acceptDeclaration(bob, REFERENT_B, Set.of(), now, (score, totals) -> {
        });

        assertThat(match.statsByPlayer().get(bob)).containsEntry("GOALS", 2);
        assertThat(match.declarationOf(bob)).isEmpty();
    }

    @Test
    void theLatestDeclarationOfASideDatesItsNewsRow() {
        match.recordScore(Score.of(3, 2), CREATOR, now);
        assertThat(match.latestDeclarationAt(Side.B)).isEmpty();

        match.declareStats(SIDE_B.get(1), Map.of("GOALS", 1), now);
        match.declareStats(SIDE_B.get(2), Map.of("GOALS", 1), now.plusSeconds(60));
        match.declareStats(SIDE_A.get(1), Map.of("GOALS", 1), now.plusSeconds(120));

        // #394: a newer declaration gives the row a new key, so it comes back once marked done.
        assertThat(match.latestDeclarationAt(Side.B)).contains(now.plusSeconds(60));
        assertThat(match.latestDeclarationAt(Side.A)).contains(now.plusSeconds(120));
    }

    @Test
    void onlyTheManagerOfTheSideAnswers() {
        match.recordScore(Score.of(3, 2), CREATOR, now);
        UUID bob = SIDE_B.get(1);
        match.declareStats(bob, Map.of("GOALS", 1), now);

        assertThatThrownBy(() -> match.acceptDeclaration(bob, CREATOR, Set.of(), now, (score, totals) -> {
        })).isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> match.declineDeclaration(bob, bob, Set.of(), now))
                .isInstanceOf(IllegalArgumentException.class);

        match.declineDeclaration(bob, REFERENT_B, Set.of(), now);
        assertThat(match.declarationOf(bob)).isEmpty();
    }

    @Test
    void theSidesTotalsAreCheckedOnAcceptance() {
        match.recordScore(Score.of(3, 2), CREATOR, now);
        UUID bob = SIDE_B.get(1);
        match.declareStats(bob, Map.of("GOALS", 2), now);

        assertThatThrownBy(() -> match.acceptDeclaration(bob, REFERENT_B, Set.of(), now, (score, totals) -> {
            throw new IllegalArgumentException("too many goals");
        })).hasMessage("too many goals");
        // Refused: the declaration still waits, nothing counts.
        assertThat(match.declarationOf(bob)).isPresent();
        assertThat(match.statsByPlayer()).isEmpty();
    }

    @Test
    void enteringTheStatsByHandAnswersTheDeclaration() {
        match.recordScore(Score.of(3, 2), CREATOR, now);
        UUID bob = SIDE_B.get(1);
        match.declareStats(bob, Map.of("GOALS", 2), now);

        match.recordPlayerStats(bob, Map.of("GOALS", 1), REFERENT_B, now, (score, totals) -> {
        });

        assertThat(match.declarationOf(bob)).isEmpty();
        assertThat(match.statsByPlayer().get(bob)).containsEntry("GOALS", 1);
    }

    @Test
    void aPlayerOfTheMatchDeclaresAfterTheScoreUntilTheEndOfTheRatingWindow() {
        UUID bob = SIDE_B.get(1);
        assertThatThrownBy(() -> match.declareStats(bob, Map.of("GOALS", 0), now))
                .hasMessageContaining("score");
        match.recordScore(Score.of(3, 2), CREATOR, now);
        assertThatThrownBy(() -> match.declareStats(UUID.randomUUID(), Map.of("GOALS", 0), now))
                .isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> match.declareStats(bob, Map.of("GOALS", -1), now))
                .isInstanceOf(IllegalArgumentException.class);

        match.validate(CREATOR, now);
        // #373: still open after validation, for as long as the rating window.
        match.declareStats(bob, Map.of("GOALS", 1), now.plus(Match.STATS_DELAY).minusSeconds(1));

        assertThatThrownBy(() -> match.declareStats(bob, Map.of("GOALS", 1), now.plus(Match.STATS_DELAY)))
                .isInstanceOf(MatchValidatedException.class);
    }

    @Test
    void aPlayerTakenOutTakesTheirDeclarationAlong() {
        match.recordScore(Score.of(3, 2), CREATOR, now);
        UUID bob = SIDE_B.get(1);
        match.declareStats(bob, Map.of("GOALS", 1), now);

        match.withdraw(bob, now);

        assertThat(match.getDeclarations()).isEmpty();
    }

    private static Stream<UUID> players(int count) {
        return Stream.generate(UUID::randomUUID).limit(count);
    }
}
