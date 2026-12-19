package com.packsport.match.internal.web;

import com.packsport.match.internal.service.RecordPlayerStats;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;

import java.util.Map;
import java.util.UUID;

/**
 * Request body for PUT /api/matches/{id}/players/{playerId}/stats and PUT /api/matches/{id}/my-stats.
 * Every stat is optional; null says nobody remembers it ("Je sais plus", #373), which counts as
 * zero: {@code {"stats": {"GOALS": 2, "ASSISTS": null}}}.
 */
record RecordPlayerStatsRequest(
        @NotNull Map<@NotBlank String, @PositiveOrZero Integer> stats) {

    RecordPlayerStats toCommand(UUID enteredBy) {
        return new RecordPlayerStats(enteredBy, stats);
    }
}
