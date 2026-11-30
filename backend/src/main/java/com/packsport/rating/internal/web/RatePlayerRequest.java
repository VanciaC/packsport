package com.packsport.rating.internal.web;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;

import java.util.Map;

/**
 * Request body for PUT /api/matches/{matchId}/ratings/{playerId}: one value from 1 to 10
 * per category of the sport, e.g. {@code {"scores": {"SPEED": 7, ..., "FAIR_PLAY": 9}}}.
 * The apps show half stars: 3.5 stars is 7. The scale itself is checked by the entity.
 */
record RatePlayerRequest(@NotEmpty Map<@NotBlank String, @NotNull Integer> scores) {
}
