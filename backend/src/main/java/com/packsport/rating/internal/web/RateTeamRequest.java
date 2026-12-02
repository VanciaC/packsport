package com.packsport.rating.internal.web;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;

import java.util.Map;

/**
 * Request body for PUT /api/matches/{matchId}/team-ratings/{side} (US-55): one value from 1 to 10
 * by half points per collective criterion, e.g. {@code {"scores": {"COHESION": 7.5, ...}}}.
 */
record RateTeamRequest(@NotEmpty Map<@NotBlank String, @NotNull Double> scores) {
}
