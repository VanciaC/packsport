package com.packsport.rating.internal.web;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;

import java.util.Map;

/**
 * Request body for POST /api/me/self-assessments: the sport and one value from 1 to 10
 * by half points per category, and an optional {@code comment} of at most 200 characters, e.g.
 * {@code {"sportCode": "FOOTBALL", "scores": {"SPEED": 6.5, ...}, "comment": "Back to club football"}}.
 * The entity trims the comment and checks its length: one rule, in one place.
 */
record SelfAssessmentRequest(
        @NotBlank String sportCode,
        @NotEmpty Map<@NotBlank String, @NotNull Double> scores,
        String comment) {
}
