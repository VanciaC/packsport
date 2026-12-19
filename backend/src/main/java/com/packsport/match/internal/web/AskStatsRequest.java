package com.packsport.match.internal.web;

import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;

import java.util.List;
import java.util.UUID;

/**
 * #373: request body for POST /api/matches/{id}/stat-requests, the players of a side its manager
 * asks for their stats: {@code {"playerIds": ["…", "…"]}}.
 */
record AskStatsRequest(@NotEmpty List<@NotNull UUID> playerIds) {
}
