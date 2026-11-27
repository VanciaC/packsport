package com.packsport.sport.internal.service;

import com.packsport.sport.InvalidScoreException;
import com.packsport.sport.PeriodScore;
import com.packsport.sport.Score;
import com.packsport.sport.Side;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

import java.util.List;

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
}
