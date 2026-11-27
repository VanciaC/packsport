package com.packsport.sport;

import org.junit.jupiter.api.Test;

import java.util.ArrayList;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class ScoreTest {

    @Test
    void buildsSinglePeriodScore() {
        Score score = Score.of(3, 2);

        assertThat(score.periods()).containsExactly(new PeriodScore(3, 2));
    }

    @Test
    void rejectsNegativePoints() {
        assertThatThrownBy(() -> Score.of(-1, 2))
                .isInstanceOf(InvalidScoreException.class)
                .hasMessageContaining("negative");
    }

    @Test
    void rejectsScoreWithoutPeriods() {
        assertThatThrownBy(() -> new Score(List.of()))
                .isInstanceOf(InvalidScoreException.class);
        assertThatThrownBy(() -> new Score(null))
                .isInstanceOf(InvalidScoreException.class);
    }

    @Test
    void isNotChangedWhenTheSourceListChanges() {
        List<PeriodScore> periods = new ArrayList<>(List.of(new PeriodScore(1, 0)));
        Score score = new Score(periods);

        periods.add(new PeriodScore(0, 1));

        assertThat(score.periods()).hasSize(1);
    }
}
