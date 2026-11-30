package com.packsport.rating.internal.model;

import org.junit.jupiter.api.Test;

import java.time.Instant;

import static org.assertj.core.api.Assertions.assertThat;

/** RG-18: where each period of the card starts. Football seasons start in September (month 9). */
class CardPeriodTest {

    private static final int SEPTEMBER = 9;

    @Test
    void allTimeHasNoStart() {
        assertThat(CardPeriod.ALL_TIME.start(Instant.parse("2026-12-01T10:00:00Z"), SEPTEMBER)).isEmpty();
    }

    @Test
    void lastMatchIsChosenByMatchNotByDate() {
        assertThat(CardPeriod.LAST_MATCH.start(Instant.parse("2026-12-01T10:00:00Z"), SEPTEMBER)).isEmpty();
    }

    @Test
    void last30DaysIsRolling() {
        assertThat(CardPeriod.LAST_30_DAYS.start(Instant.parse("2026-12-01T10:00:00Z"), SEPTEMBER))
                .contains(Instant.parse("2026-11-01T10:00:00Z"));
    }

    @Test
    void theSeasonStartedThisYearAfterItsStartMonth() {
        // 1 September 2026 at midnight in Paris (summer time, UTC+2).
        assertThat(CardPeriod.SEASON.start(Instant.parse("2026-12-01T10:00:00Z"), SEPTEMBER))
                .contains(Instant.parse("2026-08-31T22:00:00Z"));
    }

    @Test
    void theSeasonStartedLastYearBeforeItsStartMonth() {
        assertThat(CardPeriod.SEASON.start(Instant.parse("2027-05-15T10:00:00Z"), SEPTEMBER))
                .contains(Instant.parse("2026-08-31T22:00:00Z"));
    }

    @Test
    void aNewSeasonStartsAtMidnightInParis() {
        // 31 August 23:30 in Paris: still last season.
        assertThat(CardPeriod.SEASON.start(Instant.parse("2027-08-31T21:30:00Z"), SEPTEMBER))
                .contains(Instant.parse("2026-08-31T22:00:00Z"));
        // 1 September 00:30 in Paris (22:30 UTC the day before): the new season.
        assertThat(CardPeriod.SEASON.start(Instant.parse("2027-08-31T22:30:00Z"), SEPTEMBER))
                .contains(Instant.parse("2027-08-31T22:00:00Z"));
    }

    @Test
    void aJanuarySeasonIsTheCalendarYear() {
        // 1 January 2027 at midnight in Paris (winter time, UTC+1).
        assertThat(CardPeriod.SEASON.start(Instant.parse("2027-03-10T10:00:00Z"), 1))
                .contains(Instant.parse("2026-12-31T23:00:00Z"));
    }
}
