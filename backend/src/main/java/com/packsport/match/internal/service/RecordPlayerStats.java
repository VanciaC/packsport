package com.packsport.match.internal.service;

import java.util.Collections;
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;

/**
 * Input for entering the stats of one player in a match (US-17).
 *
 * @param enteredBy the manager of the player's side, the logged-in player
 * @param stats     value per stat code of the match's sport, e.g. {@code {"GOALS": 2, "ASSISTS": 1}};
 *                  null when nobody remembers it (#373)
 */
public record RecordPlayerStats(UUID enteredBy, Map<String, Integer> stats) {

    public RecordPlayerStats {
        // Not Map.copyOf, which refuses null values: #373 keeps "Je sais plus" as null.
        stats = stats == null ? Map.of() : Collections.unmodifiableMap(new HashMap<>(stats));
    }
}
