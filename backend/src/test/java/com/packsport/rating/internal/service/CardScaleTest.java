package com.packsport.rating.internal.service;

import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

import static org.assertj.core.api.Assertions.assertThat;

/** Spec §4.3: the card shows ratings out of 100 and fair play as stars. */
class CardScaleTest {

    @ParameterizedTest(name = "{0} out of 10 shows as {1}")
    @CsvSource({
            "7.6, 76",   // the spec's example
            "1, 10",     // the lowest possible value
            "6.5, 65",   // an even-count median (RG-08)
            "7.55, 76",  // rounded half up, despite 7.55 * 10 = 75.4999... in doubles
            "7.54, 75",
            "9.85, 99",  // 98.5 rounds to 99
            "9.94, 99",  // 99.4 rounds to 99
            "9.96, 99",  // 99.6 would round to 100: capped
            "10, 99",    // a perfect score is capped too
    })
    void convertsToARatingOutOfHundred(double value, int expected) {
        assertThat(CardScale.toCardRating(value)).isEqualTo(expected);
    }

    @ParameterizedTest(name = "{0} out of 10 shows as {1} stars")
    @CsvSource({
            "8.6, 4.5",  // the spec's example
            "8.4, 4.0",
            "8.5, 4.5",  // half up
            "10, 5.0",
            "1, 0.5",    // the lowest value still shows half a star
            "1.4, 0.5",
            "6.25, 3.0",
    })
    void convertsFairPlayToHalfStars(double value, double expected) {
        assertThat(CardScale.toStars(value)).isEqualTo(expected);
    }
}
