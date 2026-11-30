package com.packsport.rating.internal.model;

import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.util.Map;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class PlayerRatingTest {

    private static final UUID MATCH = UUID.randomUUID();
    private static final UUID RATER = UUID.randomUUID();
    private static final UUID RATED = UUID.randomUUID();
    private static final Instant NOW = Instant.parse("2026-11-26T22:00:00Z");

    @Test
    void keepsOneValuePerCategory() {
        PlayerRating rating = new PlayerRating(MATCH, "FOOTBALL", RATER, RATED, Map.of("SPEED", 7.5, "PASSING", 8.0), NOW);

        assertThat(rating.getScores()).containsOnly(Map.entry("SPEED", 7.5), Map.entry("PASSING", 8.0));
        assertThat(rating.getCreatedAt()).isEqualTo(NOW);
        assertThat(rating.getUpdatedAt()).isEqualTo(NOW);
    }

    @Test
    void aPlayerCannotRateThemselves() {
        assertThatThrownBy(() -> new PlayerRating(MATCH, "FOOTBALL", RATER, RATER, Map.of("SPEED", 7.0), NOW))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("self-assessment");
    }

    @Test
    void valuesGoFromOneToTen() {
        assertThatThrownBy(() -> new PlayerRating(MATCH, "FOOTBALL", RATER, RATED, Map.of("SPEED", 0.0), NOW))
                .isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> new PlayerRating(MATCH, "FOOTBALL", RATER, RATED, Map.of("SPEED", 11.0), NOW))
                .isInstanceOf(IllegalArgumentException.class);
        // By half points only (RG-06, spec v0.3).
        assertThatThrownBy(() -> new PlayerRating(MATCH, "FOOTBALL", RATER, RATED, Map.of("SPEED", 7.3), NOW))
                .isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void needsAtLeastOneCategory() {
        assertThatThrownBy(() -> new PlayerRating(MATCH, "FOOTBALL", RATER, RATED, Map.of(), NOW))
                .isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void replacingRemovesTheCategoriesLeftOut() {
        PlayerRating rating = new PlayerRating(MATCH, "FOOTBALL", RATER, RATED, Map.of("SPEED", 7.0, "PASSING", 8.0), NOW);
        Instant later = NOW.plusSeconds(3600);

        rating.replaceScores(Map.of("SPEED", 4.0), later);

        assertThat(rating.getScores()).containsOnly(Map.entry("SPEED", 4.0));
        assertThat(rating.getCreatedAt()).isEqualTo(NOW);
        assertThat(rating.getUpdatedAt()).isEqualTo(later);
    }

    @Test
    void aRejectedReplacementKeepsTheOldValues() {
        PlayerRating rating = new PlayerRating(MATCH, "FOOTBALL", RATER, RATED, Map.of("SPEED", 7.0), NOW);

        assertThatThrownBy(() -> rating.replaceScores(Map.of("SPEED", 12.0), NOW))
                .isInstanceOf(IllegalArgumentException.class);
        assertThat(rating.getScores()).containsOnly(Map.entry("SPEED", 7.0));
    }

    @Test
    void feedsTheCalculator() {
        PlayerRating rating = new PlayerRating(MATCH, "FOOTBALL", RATER, RATED, Map.of("SPEED", 7.0), NOW);

        assertThat(rating.toReceivedRatings()).containsExactly(new ReceivedRating(MATCH, RATER, "SPEED", 7.0));
    }
}
