package com.packsport.rating.internal.model;

import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class SelfAssessmentTest {

    private static final UUID PLAYER = UUID.randomUUID();
    private static final Instant NOW = Instant.parse("2026-11-30T12:00:00Z");

    @Test
    void keepsOneValuePerCategory() {
        SelfAssessment assessment = new SelfAssessment(PLAYER, "FOOTBALL", Map.of("SPEED", 6, "PASSING", 8), NOW);

        assertThat(assessment.getScores()).containsOnly(Map.entry("SPEED", 6), Map.entry("PASSING", 8));
        assertThat(assessment.getCreatedAt()).isEqualTo(NOW);
    }

    @Test
    void usesTheSameScaleAsMatchRatings() {
        assertThatThrownBy(() -> new SelfAssessment(PLAYER, "FOOTBALL", Map.of("SPEED", 0), NOW))
                .isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> new SelfAssessment(PLAYER, "FOOTBALL", Map.of("SPEED", 11), NOW))
                .isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void needsAtLeastOneCategory() {
        assertThatThrownBy(() -> new SelfAssessment(PLAYER, "FOOTBALL", Map.of(), NOW))
                .isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void aMissingValueIsRejected() {
        Map<String, Integer> scores = new HashMap<>();
        scores.put("SPEED", null);

        assertThatThrownBy(() -> new SelfAssessment(PLAYER, "FOOTBALL", scores, NOW))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("SPEED");
    }

    @Test
    void laterChangesToTheGivenMapDoNotLeakIn() {
        Map<String, Integer> scores = new HashMap<>(Map.of("SPEED", 6));
        SelfAssessment assessment = new SelfAssessment(PLAYER, "FOOTBALL", scores, NOW);

        scores.put("SPEED", 10);

        assertThat(assessment.getScores()).containsOnly(Map.entry("SPEED", 6));
    }
}
