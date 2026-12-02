package com.packsport.rating.internal.model;

import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatIllegalArgumentException;

class RatingSkipTest {

    private static final UUID MATCH = UUID.randomUUID();
    private static final UUID RATER = UUID.randomUUID();

    @Test
    void recordsWhoWasSkippedByWhom() {
        UUID teammate = UUID.randomUUID();

        RatingSkip skip = new RatingSkip(MATCH, RATER, teammate, Instant.now());

        assertThat(skip.getMatchId()).isEqualTo(MATCH);
        assertThat(skip.getRaterId()).isEqualTo(RATER);
        assertThat(skip.getSkippedId()).isEqualTo(teammate);
    }

    @Test
    void aPlayerCannotSkipThemselves() {
        assertThatIllegalArgumentException()
                .isThrownBy(() -> new RatingSkip(MATCH, RATER, RATER, Instant.now()));
    }
}
