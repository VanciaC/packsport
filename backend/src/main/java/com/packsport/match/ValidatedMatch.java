package com.packsport.match;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;

/**
 * A validated match a player played (#56), as the badges read it: nothing in it changes any more.
 *
 * @param location     the place as written on the match, or null
 * @param goalsFor     goals of the player's side, every period together
 * @param goalsAgainst goals of the other side
 * @param result       how it ended for the player's side
 * @param stats        the player's own stats in it, by stat code, e.g. {@code {"GOALS": 2}}
 * @param teammateIds  the other players of their side, guests included
 */
public record ValidatedMatch(UUID matchId, Instant playedAt, String location, int goalsFor, int goalsAgainst,
        MatchResult result, Map<String, Integer> stats, List<UUID> teammateIds) {

    public ValidatedMatch {
        stats = Map.copyOf(stats);
        teammateIds = List.copyOf(teammateIds);
    }

    /** One of the player's stats in this match; 0 when not entered. */
    public int stat(String code) {
        return stats.getOrDefault(code, 0);
    }
}
