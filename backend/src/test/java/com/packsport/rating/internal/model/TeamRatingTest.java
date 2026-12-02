package com.packsport.rating.internal.model;

import com.packsport.sport.Side;
import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.util.Map;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class TeamRatingTest {

    private static final Instant NOW = Instant.parse("2026-12-02T20:00:00Z");

    @Test
    void itsValuesFeedTheCardCalculator() {
        UUID match = UUID.randomUUID();
        UUID rater = UUID.randomUUID();
        TeamRating rating = new TeamRating(match, "FOOTBALL", rater, Side.B,
                Map.of("COHESION", 7.5, "SPIRIT", 9.0), NOW);

        assertThat(rating.toReceivedRatings()).containsExactlyInAnyOrder(
                new ReceivedRating(match, rater, "COHESION", 7.5),
                new ReceivedRating(match, rater, "SPIRIT", 9.0));
    }

    @Test
    void sendingAgainReplacesEveryValue() {
        TeamRating rating = new TeamRating(UUID.randomUUID(), "FOOTBALL", UUID.randomUUID(), Side.A,
                Map.of("COHESION", 7.5, "SPIRIT", 9.0), NOW);

        rating.replaceScores(Map.of("COHESION", 4.0), NOW.plusSeconds(60));

        assertThat(rating.getScores()).isEqualTo(Map.of("COHESION", 4.0));
        assertThat(rating.getUpdatedAt()).isEqualTo(NOW.plusSeconds(60));
    }

    @Test
    void valuesStayOnTheScale() {
        assertThatThrownBy(() -> new TeamRating(UUID.randomUUID(), "FOOTBALL", UUID.randomUUID(), Side.A,
                Map.of("COHESION", 10.5), NOW))
                .isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> new TeamRating(UUID.randomUUID(), "FOOTBALL", UUID.randomUUID(), Side.A,
                Map.of(), NOW))
                .isInstanceOf(IllegalArgumentException.class);
    }
}
