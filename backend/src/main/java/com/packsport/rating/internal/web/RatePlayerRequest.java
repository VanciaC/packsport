package com.packsport.rating.internal.web;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;

import java.util.Map;

/**
 * Request body for PUT /api/matches/{matchId}/ratings/{playerId}: one value from 1 to 10
 * by half points per category of the sport, e.g. {@code {"scores": {"SPEED": 7.5, ..., "FAIR_PLAY": 9}}}.
 * The scale itself is checked by the entity.
 *
 * @param signed US-58: true to sign the rating, false for anonymous; left out, the choice already
 *               made stays (anonymous for a new rating)
 */
record RatePlayerRequest(@NotEmpty Map<@NotBlank String, @NotNull Double> scores, Boolean signed) {
}
