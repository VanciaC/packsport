package com.packsport.rating.internal.service;

import org.junit.jupiter.api.Test;

import java.time.Duration;
import java.time.Instant;

import static org.assertj.core.api.Assertions.assertThat;

class RatingWindowTest {

    private static final Instant SCORE_ENTERED = Instant.parse("2026-11-26T21:00:00Z");

    @Test
    void lastsSeventyTwoHours() {
        assertThat(RatingWindow.closesAt(SCORE_ENTERED)).contains(Instant.parse("2026-11-29T21:00:00Z"));
    }

    @Test
    void isNotOpenWithoutAScore() {
        assertThat(RatingWindow.closesAt(null)).isEmpty();
        assertThat(RatingWindow.isOpen(null, SCORE_ENTERED)).isFalse();
    }

    @Test
    void opensWhenTheScoreIsEntered() {
        assertThat(RatingWindow.isOpen(SCORE_ENTERED, SCORE_ENTERED.minusSeconds(1))).isFalse();
        assertThat(RatingWindow.isOpen(SCORE_ENTERED, SCORE_ENTERED)).isTrue();
    }

    @Test
    void closesAtTheEndOfTheWindow() {
        Instant end = SCORE_ENTERED.plus(Duration.ofHours(72));

        assertThat(RatingWindow.isOpen(SCORE_ENTERED, end.minusSeconds(1))).isTrue();
        assertThat(RatingWindow.isOpen(SCORE_ENTERED, end)).isFalse();
    }

    @Test
    void closesEarlyOnceEveryoneHasFinished() {
        Instant early = SCORE_ENTERED.plus(Duration.ofHours(5));

        assertThat(RatingWindow.closesAt(SCORE_ENTERED, early)).contains(early);
        assertThat(RatingWindow.isOpen(SCORE_ENTERED, early, early.minusSeconds(1))).isTrue();
        assertThat(RatingWindow.isOpen(SCORE_ENTERED, early, early)).isFalse();
    }

    @Test
    void withoutAnEarlyClosureKeepsTheFullWindow() {
        Instant end = SCORE_ENTERED.plus(Duration.ofHours(72));

        assertThat(RatingWindow.closesAt(SCORE_ENTERED, null)).contains(end);
        assertThat(RatingWindow.isOpen(SCORE_ENTERED, null, end.minusSeconds(1))).isTrue();
        // A closure after the end changes nothing: the window was already over.
        assertThat(RatingWindow.closesAt(SCORE_ENTERED, end.plusSeconds(60))).contains(end);
    }
}
