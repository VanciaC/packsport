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

/** #297: the opponent team contests the score, then both sides answer in turn until they agree. */
class MatchScoreContestTest {

    private static final UUID CREATOR = UUID.randomUUID();
    private static final UUID CAPTAIN = UUID.randomUUID();
    private static final Score RECORDED = Score.of(4, 2);
    private static final Score REAL = Score.of(4, 3);

    private final Instant now = Instant.now();
    private final Match match = scoredAgainstATeam(now);

    @Test
    void contestingWaitsForTheCreatorAndLeavesTheScoreAsItWas() {
        match.contestScore(REAL, CAPTAIN, now);

        assertThat(match.isScoreContested()).isTrue();
        assertThat(match.proposedScore()).contains(REAL);
        assertThat(match.scoreAnswerSide()).isEqualTo(Side.A);
        assertThat(match.getScoreProposedBy()).isEqualTo(CAPTAIN);
        assertThat(match.contestEndsAt()).contains(now.plus(Duration.ofDays(2)));
        assertThat(match.score()).contains(RECORDED);
    }

    @Test
    void acceptingMakesTheScoreFinal() {
        match.contestScore(REAL, CAPTAIN, now);

        match.acceptScore(Side.A, Set.of(), now);

        assertThat(match.score()).contains(REAL);
        assertThat(match.getScoreEnteredBy()).isEqualTo(CAPTAIN);
        assertThat(match.isScoreContested()).isFalse();
        assertThat(match.proposedScore()).isEmpty();
        // Neither side can come back on it.
        assertThat(match.canContestScore(now)).isFalse();
        assertThat(match.canEnterScore(CREATOR, now)).isFalse();
        assertThatThrownBy(() -> match.recordScore(RECORDED, CREATOR, now))
                .isInstanceOf(IllegalArgumentException.class).hasMessageContaining("agreed");
    }

    @Test
    void eachSideAnswersInTurnWithoutMoreTime() {
        match.contestScore(REAL, CAPTAIN, now);
        Instant nextDay = now.plus(Duration.ofDays(1));

        // The one who proposed cannot accept their own score.
        assertThatThrownBy(() -> match.acceptScore(Side.B, Set.of(), nextDay))
                .isInstanceOf(IllegalArgumentException.class).hasMessageContaining("other team");
        match.proposeScore(Score.of(5, 3), CREATOR, Side.A, nextDay);

        assertThat(match.scoreAnswerSide()).isEqualTo(Side.B);
        assertThat(match.contestEndsAt()).contains(now.plus(Duration.ofDays(2)));
        match.acceptScore(Side.B, Set.of(), nextDay);
        assertThat(match.score()).contains(Score.of(5, 3));
    }

    @Test
    void theSameScoreIsNeitherAContestNorAnAnswer() {
        assertThatThrownBy(() -> match.contestScore(RECORDED, CAPTAIN, now))
                .isInstanceOf(IllegalArgumentException.class).hasMessageContaining("different");
        match.contestScore(REAL, CAPTAIN, now);
        assertThatThrownBy(() -> match.proposeScore(REAL, CREATOR, Side.A, now))
                .isInstanceOf(IllegalArgumentException.class).hasMessageContaining("accept it");
    }

    @Test
    void nothingIsAnsweredOnceTheTwoDaysAreOver() {
        match.contestScore(REAL, CAPTAIN, now);
        Instant late = now.plus(Match.CONTEST_DELAY);

        assertThat(match.canAnswerContest(late.minusSeconds(1))).isTrue();
        assertThat(match.canAnswerContest(late)).isFalse();
        assertThatThrownBy(() -> match.acceptScore(Side.A, Set.of(), late)).isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void whileContestedNothingElseChangesAndTheMatchDoesNotValidate() {
        match.contestScore(REAL, CAPTAIN, now);

        assertThatThrownBy(() -> match.recordScore(REAL, CREATOR, now)).hasMessageContaining("contested");
        assertThatThrownBy(() -> match.validate(CREATOR, now)).hasMessageContaining("contested");
        assertThatThrownBy(() -> match.recordPlayerStats(CREATOR, Map.of("GOALS", 1), CREATOR, now, (s, t) -> { }))
                .hasMessageContaining("contested");
        assertThat(match.canEnterScore(CREATOR, now)).isFalse();
        // Not even by the delay: it would open the ratings on a score in dispute.
        assertThat(match.validatedAt(match.validatesAt().plusSeconds(1))).isEmpty();
        assertThat(match.ratingOpensAt(match.validatesAt().plusSeconds(1))).isEmpty();
    }

    @Test
    void anEarlyAgreementDoesNotMoveTheAutomaticValidation() {
        match.contestScore(REAL, CAPTAIN, now);
        match.acceptScore(Side.A, Set.of(), now.plusSeconds(60));

        assertThat(match.validatesAt()).isEqualTo(match.getCreatedAt().plus(Match.VALIDATION_DELAY));
    }

    @Test
    void aLateAgreementLeavesADayBeforeTheAutomaticValidation() {
        Instant contested = match.validatesAt().minusSeconds(60);
        Instant agreed = contested.plus(Duration.ofHours(40));
        match.contestScore(REAL, CAPTAIN, contested);
        match.acceptScore(Side.A, Set.of(), agreed);

        assertThat(match.validatedAt(agreed)).isEmpty();
        assertThat(match.ratingOpensAt(agreed.plus(Match.AGREEMENT_GRACE))).contains(agreed.plus(Match.AGREEMENT_GRACE));
    }

    @Test
    void onlyTheStatsThatNoLongerFitAreRemoved() {
        UUID opponent = match.playerIds(Side.B).getFirst();
        match.recordPlayerStats(CREATOR, Map.of("GOALS", 4), CREATOR, now, (s, t) -> { });
        // #349: side B's stats are its team's to enter, not the creator's.
        match.recordPlayerStats(opponent, Map.of("GOALS", 2), CAPTAIN, List.of(OPPONENT_TEAM), now, (s, t) -> { });
        match.contestScore(Score.of(2, 2), CAPTAIN, now);

        match.acceptScore(Side.A, Set.of(Side.A), now);

        assertThat(match.statsByPlayer()).containsOnlyKeys(opponent);
    }

    @Test
    void theOpponentContestsInsteadOfOverwritingTheScore() {
        Match withReferent = againstATeam(CAPTAIN);
        assertThat(withReferent.canEnterScore(CAPTAIN, now)).as("nobody entered it yet").isTrue();
        withReferent.recordScore(RECORDED, CREATOR, now);

        assertThat(withReferent.canEnterScore(CAPTAIN, now)).isFalse();
        assertThatThrownBy(() -> withReferent.recordScore(REAL, CAPTAIN, now))
                .isInstanceOf(IllegalArgumentException.class).hasMessageContaining("contest it");
        assertThat(withReferent.canEnterScore(CREATOR, now)).isTrue();
    }

    @Test
    void onlyAScoreAgainstAConfirmedTeamAndNotFinalCanBeContested() {
        assertThat(againstATeam(null).canContestScore(now)).as("no score").isFalse();
        Match byHand = new Match("FOOTBALL", now.minus(Duration.ofHours(2)), null, 5, 0, CREATOR,
                new Lineup(null, withFirst(CREATOR)), new Lineup("Les Lions", withFirst(UUID.randomUUID())));
        byHand.recordScore(RECORDED, CREATOR, now);
        assertThat(byHand.canContestScore(now)).as("side B composed by hand").isFalse();
        // #349: the team said the score is right, so the creator can validate.
        match.confirmScore(now);
        match.validate(CREATOR, now);
        assertThatThrownBy(() -> match.contestScore(REAL, CAPTAIN, now)).isInstanceOf(MatchValidatedException.class);
    }

    private static final UUID OPPONENT_TEAM = UUID.randomUUID();

    private static Match scoredAgainstATeam(Instant now) {
        Match match = againstATeam(null);
        match.recordScore(RECORDED, CREATOR, now);
        return match;
    }

    private static Match againstATeam(UUID referentB) {
        return new Match("FOOTBALL", Instant.now().minus(Duration.ofHours(2)), null, 5, 0, CREATOR,
                new Lineup("Les Bleus", withFirst(CREATOR), null, null),
                new Lineup("Les Lions", withFirst(referentB == null ? UUID.randomUUID() : referentB), referentB,
                        OPPONENT_TEAM));
    }

    private static List<UUID> withFirst(UUID first) {
        return Stream.concat(Stream.of(first), Stream.generate(UUID::randomUUID).limit(4)).toList();
    }
}
