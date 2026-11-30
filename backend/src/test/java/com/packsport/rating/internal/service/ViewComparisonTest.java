package com.packsport.rating.internal.service;

import org.junit.jupiter.api.Test;

import java.util.OptionalDouble;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.within;

/** US-30: the gap per category between the player's view and the others'. */
class ViewComparisonTest {

    @Test
    void aPositiveGapMeansThePlayerRatesThemselvesHigher() {
        var line = new ViewComparison.Line("SPEED", "Speed", OptionalDouble.of(6.5), OptionalDouble.of(8.5));

        assertThat(line.gap().getAsDouble()).isEqualTo(2.0);
    }

    @Test
    void aNegativeGapMeansThePlayerUnderestimatesThemselves() {
        var line = new ViewComparison.Line("SPEED", "Speed", OptionalDouble.of(7.1667), OptionalDouble.of(5));

        assertThat(line.gap().getAsDouble()).isCloseTo(-2.1667, within(0.0001));
    }

    @Test
    void noGapWithoutTheOthersView() {
        // RG-09: under three raters, there is nothing to compare with.
        var line = new ViewComparison.Line("SPEED", "Speed", OptionalDouble.empty(), OptionalDouble.of(8));

        assertThat(line.gap()).isEmpty();
    }

    @Test
    void noGapWithoutASelfAssessment() {
        var line = new ViewComparison.Line("SPEED", "Speed", OptionalDouble.of(6.5), OptionalDouble.empty());

        assertThat(line.gap()).isEmpty();
    }
}
