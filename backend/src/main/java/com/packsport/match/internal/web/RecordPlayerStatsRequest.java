package com.packsport.match.internal.web;

import com.packsport.match.internal.service.RecordPlayerStats;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;

import java.util.Map;
import java.util.UUID;

/**
 * Request body for PUT /api/matches/{id}/players/{playerId}/stats. In football, goals
 * are required and assists optional: {@code {"stats": {"GOALS": 2, "ASSISTS": 1}}}. The logged-in player enters them.
 */
record RecordPlayerStatsRequest(
        @NotNull Map<@NotBlank String, @NotNull @PositiveOrZero Integer> stats) {

    RecordPlayerStats toCommand(UUID enteredBy) {
        return new RecordPlayerStats(enteredBy, stats);
    }
}
