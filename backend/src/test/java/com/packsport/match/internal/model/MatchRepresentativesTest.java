package com.packsport.match.internal.model;

import com.packsport.match.MatchValidatedException;
import com.packsport.sport.Score;
import com.packsport.sport.Side;
import org.junit.jupiter.api.Test;

import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Stream;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/**
 * #349: against an app team, each team's captain and managers handle its side, and the opponent
 * team answers the score side A entered ("Score correct" or a contest) before the match validates.
 */
class MatchRepresentativesTest {

    private static final Instant PLAYED_AT = Instant.now().minus(Duration.ofHours(2));
    private static final UUID CREATOR = UUID.randomUUID();
    private static final UUID OWN_TEAM = UUID.randomUUID();
    private static final UUID OPPONENT_TEAM = UUID.randomUUID();
    private static final List<UUID> OPPONENT = List.of(OPPONENT_TEAM);

    @Test
    void aTeamsCaptainOrManagerManagesItsSideWithoutPlaying() {
        Instant now = Instant.now();
        Match match = confirmed(now);
        UUID manager = UUID.randomUUID();

        assertThat(match.manages(manager, Side.B, OPPONENT)).isTrue();
        assertThat(match.manages(manager, Side.A, OPPONENT)).isFalse();
        // Another team's manager does not.
        assertThat(match.manages(manager, Side.B, List.of(UUID.randomUUID()))).isFalse();
        // Side A's team, as well, for its own captain and managers.
        assertThat(match.manages(manager, Side.A, List.of(OWN_TEAM))).isTrue();
    }

    @Test
    void theCreatorNoLongerManagesAConfirmedOpponentsSide() {
        Instant now = Instant.now();
        Match waiting = waitingForOpponent(now);
        // While the team has not answered, side B is nobody's but the creator's.
        assertThat(waiting.manages(CREATOR, Side.B)).isTrue();
        assertThat(waiting.manages(UUID.randomUUID(), Side.B, OPPONENT)).isFalse();

        waiting.acceptOpponent(players(5), List.of(), null, now);

        assertThat(waiting.manages(CREATOR, Side.B)).isFalse();
        assertThat(waiting.manages(CREATOR, Side.A)).isTrue();
    }

    @Test
    void theOpponentsManagerEntersItsPlayersStats() {
        Instant now = Instant.now();
        Match match = confirmed(now);
        match.recordScore(Score.of(3, 2), CREATOR, now);
        UUID manager = UUID.randomUUID();
        UUID scorer = match.playerIds(Side.B).getFirst();

        match.recordPlayerStats(scorer, Map.of("GOALS", 2), manager, OPPONENT, now, (score, totals) -> {
        });

        assertThat(match.statsByPlayer().get(scorer)).containsEntry("GOALS", 2);
        assertThat(match.hasStats(Side.B)).isTrue();
        assertThat(match.hasStats(Side.A)).isFalse();
        // The creator can no longer enter them.
        assertThatThrownBy(() -> match.recordPlayerStats(scorer, Map.of("GOALS", 1), CREATOR, now,
                (score, totals) -> {
                })).isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void aScoreSideAEntersWaitsForTheOpponentsAnswer() {
        Instant now = Instant.now();
        Match match = confirmed(now);

        match.recordScore(Score.of(3, 2), CREATOR, now);

        assertThat(match.isAwaitingScoreAnswer(now)).isTrue();
        assertThat(match.scoreAnswerBy()).contains(now.plus(Match.CONTEST_DELAY));
        assertThatThrownBy(() -> match.validate(CREATOR, now))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("answer the score");
        // Nor by the delay while the opponent may still answer.
        Instant beforeAnswerEnds = now.plus(Match.CONTEST_DELAY).minusSeconds(1);
        assertThat(match.validatedAt(beforeAnswerEnds)).isEmpty();
    }

    @Test
    void scoreCorrectMakesItFinalAndLetsTheCreatorValidate() {
        Instant now = Instant.now();
        Match match = confirmed(now);
        match.recordScore(Score.of(3, 2), CREATOR, now);

        match.confirmScore(now.plusSeconds(60));

        assertThat(match.isAwaitingScoreAnswer(now.plusSeconds(61))).isFalse();
        assertThat(match.getScoreAgreedAt()).isNotNull();
        assertThatThrownBy(() -> match.recordScore(Score.of(4, 2), CREATOR, now.plusSeconds(90)))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("agreed");
        match.validate(CREATOR, now.plusSeconds(120));
        assertThat(match.isValidated(now.plusSeconds(121))).isTrue();
        assertThatThrownBy(() -> match.confirmScore(now.plusSeconds(180))).isInstanceOf(MatchValidatedException.class);
    }

    @Test
    void withoutAnswerTheScoreStandsOnceItsTimeIsOver() {
        Instant now = Instant.now();
        Match match = confirmed(now);
        match.recordScore(Score.of(3, 2), CREATOR, now);
        Instant over = now.plus(Match.CONTEST_DELAY);

        assertThat(match.isAwaitingScoreAnswer(over)).isFalse();
        assertThatThrownBy(() -> match.confirmScore(over)).isInstanceOf(IllegalArgumentException.class);
        match.validate(CREATOR, over);
        assertThat(match.isValidated(over)).isTrue();
    }

    @Test
    void theAutomaticValidationWaitsForTheAnswerToEnd() {
        Instant created = Instant.now();
        Match match = confirmed(created);
        // Entered just before the 72 h: the answer runs 2 days past them.
        Instant entered = created.plus(Match.VALIDATION_DELAY).minus(Duration.ofHours(1));
        match.recordScore(Score.of(3, 2), CREATOR, entered);

        assertThat(match.validatesAt()).isEqualTo(entered.plus(Match.CONTEST_DELAY));
        assertThat(match.validatedAt(created.plus(Match.VALIDATION_DELAY).plusSeconds(1))).isEmpty();
        assertThat(match.validatedAt(entered.plus(Match.CONTEST_DELAY))).isPresent();
    }

    @Test
    void aScoreEnteredBeforeTheTeamAnswersWaitsFromItsAnswer() {
        Instant now = Instant.now();
        Match match = waitingForOpponent(now);
        match.recordScore(Score.of(3, 2), CREATOR, now);
        assertThat(match.isAwaitingScoreAnswer(now)).isFalse();

        Instant accepted = now.plus(Duration.ofHours(5));
        match.acceptOpponent(players(5), List.of(), null, accepted);

        assertThat(match.scoreAnswerBy()).contains(accepted.plus(Match.CONTEST_DELAY));
    }

    @Test
    void theOpponentsOwnScoreNeedsNoAnswer() {
        Instant now = Instant.now();
        Match match = confirmed(now);
        UUID manager = UUID.randomUUID();

        match.recordScore(Score.of(3, 2), manager, now, Map.of(), OPPONENT);

        assertThat(match.isAwaitingScoreAnswer(now)).isFalse();
        // The creator validates it: that is their answer.
        match.validate(CREATOR, now);
    }

    @Test
    void aContestIsTheAnswer() {
        Instant now = Instant.now();
        Match match = confirmed(now);
        match.recordScore(Score.of(3, 2), CREATOR, now);

        match.contestScore(Score.of(2, 2), UUID.randomUUID(), now);

        assertThat(match.isAwaitingScoreAnswer(now)).isFalse();
        assertThat(match.scoreAnswerBy()).isEmpty();
        assertThat(match.isScoreContested()).isTrue();
    }

    @Test
    void anUnverifiedMatchWaitsForNoAnswer() {
        Instant now = Instant.now();
        Match byHand = new Match("FOOTBALL", PLAYED_AT, null, 5, 0, CREATOR,
                new Lineup(null, withCreator()), new Lineup("Les Lions", players(5)));

        byHand.recordScore(Score.of(3, 2), CREATOR, now);

        assertThat(byHand.isAwaitingScoreAnswer(now)).isFalse();
    }

    /** Side A from my team, side B from an app team that confirmed it played. */
    private static Match confirmed(Instant now) {
        Match match = waitingForOpponent(now);
        match.acceptOpponent(players(5), List.of(), null, now);
        return match;
    }

    private static Match waitingForOpponent(Instant sent) {
        Match match = new Match("FOOTBALL", PLAYED_AT, null, 5, 2, CREATOR,
                new Lineup("Les Bleus", withCreator(), null, OWN_TEAM),
                new Lineup("Les Lions", List.of(), null, OPPONENT_TEAM, 5));
        match.awaitOpponent(sent);
        return match;
    }

    private static List<UUID> withCreator() {
        return Stream.concat(Stream.of(CREATOR), players(4).stream()).toList();
    }

    private static List<UUID> players(int count) {
        return Stream.generate(UUID::randomUUID).limit(count).toList();
    }
}
