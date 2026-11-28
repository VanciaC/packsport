package com.packsport.match.internal.service;

import java.util.Map;
import java.util.UUID;

/**
 * Input for entering the stats of one player in a match (US-17).
 *
 * @param enteredBy the manager of the player's side; replaced by the logged-in player once authentication exists (#15)
 * @param stats     value per stat code of the match's sport, e.g. {@code {"GOALS": 2, "ASSISTS": 1}}
 */
public record RecordPlayerStats(UUID enteredBy, Map<String, Integer> stats) {

    public RecordPlayerStats {
        stats = stats == null ? Map.of() : Map.copyOf(stats);
    }
}
