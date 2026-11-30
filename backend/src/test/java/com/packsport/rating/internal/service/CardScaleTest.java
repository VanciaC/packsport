package com.packsport.rating.internal.service;

import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

import static org.assertj.core.api.Assertions.assertThat;

/** Spec §4.3 (v0.3): the card shows every value out of 10, with one decimal. */
class CardScaleTest {

    @ParameterizedTest(name = "{0} shows as {1}")
    @CsvSource({
            "7.6, 7.6",       // a value that already has one decimal stays as it is
            "1, 1.0",         // the lowest possible value
            "10, 10.0",       // a perfect score: no cap any more
            "6.75, 6.8",      // an even-count median of half points (RG-08), half up
            "7.55, 7.6",      // half up, despite 7.55 being 7.5499... in doubles
            "7.54, 7.5",
            "7.625, 7.6",     // a mean of medians
            "7.1666667, 7.2", // a mean over six categories (RG-11)
            "-1.15, -1.2",    // a gap between two views rounds away from zero
            "-0.04, 0.0",
    })
    void roundsToOneDecimal(double value, double expected) {
        assertThat(CardScale.toCardValue(value)).isEqualTo(expected);
    }
}
