package com.packsport.sport.internal.service;

import com.packsport.sport.InvalidScoreException;
import com.packsport.sport.InvalidStatsException;
import com.packsport.sport.PeriodScore;
import com.packsport.sport.Score;
import com.packsport.sport.Side;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class FootballRulesTest {

    private final FootballRules rules = new FootballRules();

    @Test
    void appliesToFootball() {
        assertThat(rules.sportCode()).isEqualTo("FOOTBALL");
    }

    @ParameterizedTest
    @CsvSource({"0, 0", "5, 3", "12, 11"})
    void acceptsSinglePeriodScores(int sideA, int sideB) {
        assertThatCode(() -> rules.validate(Score.of(sideA, sideB))).doesNotThrowAnyException();
    }

    @Test
    void rejectsScoreWithSeveralPeriods() {
        Score twoHalves = new Score(List.of(new PeriodScore(1, 0), new PeriodScore(0, 2)));

        assertThatThrownBy(() -> rules.validate(twoHalves))
                .isInstanceOf(InvalidScoreException.class)
                .hasMessageContaining("exactly one period");
    }

    @Test
    void sideAWinsWhenItScoresMore() {
        assertThat(rules.winner(Score.of(4, 2))).contains(Side.A);
    }

    @Test
    void sideBWinsWhenItScoresMore() {
        assertThat(rules.winner(Score.of(1, 3))).contains(Side.B);
    }

    @ParameterizedTest
    @CsvSource({"0, 0", "2, 2"})
    void equalScoresAreADraw(int sideA, int sideB) {
        assertThat(rules.winner(Score.of(sideA, sideB))).isEmpty();
    }

    @Test
    void winnerRejectsInvalidScore() {
        Score twoHalves = new Score(List.of(new PeriodScore(1, 0), new PeriodScore(0, 2)));

        assertThatThrownBy(() -> rules.winner(twoHalves)).isInstanceOf(InvalidScoreException.class);
    }

    @Test
    void goalsAloneAreEnough() {
        assertThatCode(() -> rules.validatePlayerStats(Map.of("GOALS", 2))).doesNotThrowAnyException();
    }

    @Test
    void zeroGoalsIsAValidAnswer() {
        assertThatCode(() -> rules.validatePlayerStats(Map.of("GOALS", 0, "ASSISTS", 1))).doesNotThrowAnyException();
    }

    @Test
    void goalsAreRequired() {
        assertThatThrownBy(() -> rules.validatePlayerStats(Map.of("ASSISTS", 1)))
                .isInstanceOf(InvalidStatsException.class)
                .hasMessageContaining("Goals are required");
    }

    @Test
    void sideGoalsCanReachTheScore() {
        assertThatCode(() -> rules.validateStatTotals(Score.of(4, 2),
                Map.of(Side.A, Map.of("GOALS", 4), Side.B, Map.of("GOALS", 2))))
                .doesNotThrowAnyException();
    }

    @Test
    void sideGoalsCanStayBelowTheScore() {
        // Own goals, or a player who didn't enter their stats yet.
        assertThatCode(() -> rules.validateStatTotals(Score.of(4, 2), Map.of(Side.A, Map.of("GOALS", 1))))
                .doesNotThrowAnyException();
    }

    @Test
    void noStatsAtAllIsValid() {
        assertThatCode(() -> rules.validateStatTotals(Score.of(0, 0), Map.of())).doesNotThrowAnyException();
    }

    @ParameterizedTest
    @CsvSource({"A, 5", "B, 3"})
    void rejectsMoreGoalsThanTheSideScored(Side side, int goals) {
        assertThatThrownBy(() -> rules.validateStatTotals(Score.of(4, 2), Map.of(side, Map.of("GOALS", goals))))
                .isInstanceOf(InvalidStatsException.class)
                .hasMessageContaining("Side " + side + " players have " + goals + " goals");
    }

    @Test
    void assistsAreNotBoundedByTheScore() {
        // Not checked for now: assists are optional and entered from memory (US-17).
        assertThatCode(() -> rules.validateStatTotals(Score.of(1, 0), Map.of(Side.A, Map.of("GOALS", 1, "ASSISTS", 3))))
                .doesNotThrowAnyException();
    }
}
