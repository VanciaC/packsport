package com.packsport.sport.internal.service;

import com.packsport.sport.InvalidScoreException;
import com.packsport.sport.InvalidStatsException;
import com.packsport.sport.PeriodScore;
import com.packsport.sport.Score;
import com.packsport.sport.Side;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

import java.util.HashMap;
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

    /** #373: nobody remembers who scored what in a 5-a-side, so no stat is required. */
    @Test
    void goalsAndAssistsAreBothOptional() {
        assertThatCode(() -> rules.validatePlayerStats(Map.of("ASSISTS", 1))).doesNotThrowAnyException();
        assertThatCode(() -> rules.validatePlayerStats(Map.of())).doesNotThrowAnyException();
        assertThatCode(() -> rules.validatePlayerStats(unknown())).doesNotThrowAnyException();
    }

    /** #373: "Je sais plus" is a null value, which counts as zero against the score. */
    @Test
    void anUnknownStatCountsAsZero() {
        Map<String, Integer> stats = unknown();
        stats.put("GOALS", 2);

        assertThatCode(() -> rules.validatePlayerStats(Score.of(2, 0), Side.A, stats)).doesNotThrowAnyException();
        assertThatCode(() -> rules.validatePlayerStats(Score.of(0, 0), Side.A, unknown())).doesNotThrowAnyException();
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
    void sideAssistsCanReachTheScore() {
        assertThatCode(() -> rules.validateStatTotals(Score.of(4, 2),
                Map.of(Side.A, Map.of("GOALS", 4, "ASSISTS", 4))))
                .doesNotThrowAnyException();
    }

    @ParameterizedTest
    @CsvSource({"A, 5", "B, 3"})
    void rejectsMoreAssistsThanTheSideScored(Side side, int assists) {
        // A goal has at most one assist.
        assertThatThrownBy(() -> rules.validateStatTotals(Score.of(4, 2),
                Map.of(side, Map.of("GOALS", 0, "ASSISTS", assists))))
                .isInstanceOf(InvalidStatsException.class)
                .hasMessageContaining("Side " + side + " players have " + assists + " assists");
    }

    @ParameterizedTest
    @CsvSource({"7, 0", "4, 3", "0, 7", "2, 1"})
    void playerGoalsAndAssistsCanReachTheSideScore(int goals, int assists) {
        assertThatCode(() -> rules.validatePlayerStats(Score.of(7, 2), Side.A,
                Map.of("GOALS", goals, "ASSISTS", assists)))
                .doesNotThrowAnyException();
    }

    @ParameterizedTest
    @CsvSource({"7, 7", "4, 4", "0, 8", "8, 0"})
    void rejectsPlayerGoalsAndAssistsAboveTheSideScore(int goals, int assists) {
        // Nobody assists their own goal: 7 goals and 7 assists need 14 goals.
        assertThatThrownBy(() -> rules.validatePlayerStats(Score.of(7, 2), Side.A,
                Map.of("GOALS", goals, "ASSISTS", assists)))
                .isInstanceOf(InvalidStatsException.class)
                .hasMessageContaining("more than their side's score of 7");
    }

    @Test
    void playerStatsAreCheckedAgainstTheirOwnSide() {
        // 3 for side B, whose score is 2.
        assertThatThrownBy(() -> rules.validatePlayerStats(Score.of(7, 2), Side.B,
                Map.of("GOALS", 2, "ASSISTS", 1)))
                .isInstanceOf(InvalidStatsException.class);
    }

    @Test
    void playerWithoutAssistsOnlyCountsGoals() {
        assertThatCode(() -> rules.validatePlayerStats(Score.of(3, 0), Side.A, Map.of("GOALS", 3)))
                .doesNotThrowAnyException();
    }

    /** Goals and assists nobody remembers: null values, which Map.of refuses. */
    private static Map<String, Integer> unknown() {
        Map<String, Integer> stats = new HashMap<>();
        stats.put("GOALS", null);
        stats.put("ASSISTS", null);
        return stats;
    }
}
