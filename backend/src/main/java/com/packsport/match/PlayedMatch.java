package com.packsport.match;

import java.time.Instant;
import java.util.Map;
import java.util.UUID;

/**
 * A match a player played, with their own stats in it (US-17), for the card's totals (US-33).
 *
 * @param stats  by stat code, e.g. {@code {"GOALS": 2}}; empty when none were entered for them
 * @param result how it ended for the player's side (US-33); null while there is no score
 */
public record PlayedMatch(UUID matchId, Instant playedAt, Map<String, Integer> stats, MatchResult result) {

    public PlayedMatch {
        stats = Map.copyOf(stats);
    }
}
