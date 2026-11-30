package com.packsport.rating.internal.web;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;

import java.util.Map;

/**
 * Request body for POST /api/me/self-assessments: the sport and one value from 1 to 10
 * per category, e.g. {@code {"sportCode": "FOOTBALL", "scores": {"SPEED": 6, ...}}}.
 */
record SelfAssessmentRequest(
        @NotBlank String sportCode,
        @NotEmpty Map<@NotBlank String, @NotNull Integer> scores) {
}
