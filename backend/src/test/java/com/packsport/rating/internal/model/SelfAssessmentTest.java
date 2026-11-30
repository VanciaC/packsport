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
        SelfAssessment assessment = new SelfAssessment(PLAYER, "FOOTBALL", Map.of("SPEED", 6.0, "PASSING", 8.0), null, NOW);

        assertThat(assessment.getScores()).containsOnly(Map.entry("SPEED", 6.0), Map.entry("PASSING", 8.0));
        assertThat(assessment.getCreatedAt()).isEqualTo(NOW);
    }

    @Test
    void usesTheSameScaleAsMatchRatings() {
        assertThatThrownBy(() -> new SelfAssessment(PLAYER, "FOOTBALL", Map.of("SPEED", 0.0), null, NOW))
                .isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> new SelfAssessment(PLAYER, "FOOTBALL", Map.of("SPEED", 11.0), null, NOW))
                .isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void needsAtLeastOneCategory() {
        assertThatThrownBy(() -> new SelfAssessment(PLAYER, "FOOTBALL", Map.of(), null, NOW))
                .isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void aMissingValueIsRejected() {
        Map<String, Double> scores = new HashMap<>();
        scores.put("SPEED", null);

        assertThatThrownBy(() -> new SelfAssessment(PLAYER, "FOOTBALL", scores, null, NOW))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("SPEED");
    }

    @Test
    void laterChangesToTheGivenMapDoNotLeakIn() {
        Map<String, Double> scores = new HashMap<>(Map.of("SPEED", 6.0));
        SelfAssessment assessment = new SelfAssessment(PLAYER, "FOOTBALL", scores, null, NOW);

        scores.put("SPEED", 10.0);

        assertThat(assessment.getScores()).containsOnly(Map.entry("SPEED", 6.0));
    }

    @Test
    void keepsAnOptionalCommentTrimmed() {
        SelfAssessment assessment = new SelfAssessment(PLAYER, "FOOTBALL", Map.of("SPEED", 6.0),
                "  Back to club football  ", NOW);

        assertThat(assessment.getComment()).isEqualTo("Back to club football");
    }

    @Test
    void aBlankCommentMeansNone() {
        assertThat(new SelfAssessment(PLAYER, "FOOTBALL", Map.of("SPEED", 6.0), "   ", NOW).getComment()).isNull();
        assertThat(new SelfAssessment(PLAYER, "FOOTBALL", Map.of("SPEED", 6.0), null, NOW).getComment()).isNull();
    }

    @Test
    void aCommentHasAtMostTwoHundredCharacters() {
        String longest = "a".repeat(SelfAssessment.COMMENT_MAX_LENGTH);

        assertThat(new SelfAssessment(PLAYER, "FOOTBALL", Map.of("SPEED", 6.0), longest, NOW).getComment())
                .hasSize(200);
        assertThatThrownBy(() -> new SelfAssessment(PLAYER, "FOOTBALL", Map.of("SPEED", 6.0), longest + "a", NOW))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("200");
    }
}
