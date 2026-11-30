package com.packsport.match;

import com.packsport.sport.Side;

import java.time.Instant;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

/**
 * What other modules need to know about a match, without the entity.
 *
 * @param scoreEnteredAt when the score was last entered; null while there is no score
 * @param sides          side of every player who attended
 */
public record MatchSummary(
        UUID id,
        String sportCode,
        Instant playedAt,
        Instant scoreEnteredAt,
        Map<UUID, Side> sides) {

    public MatchSummary {
        sides = Map.copyOf(sides);
    }

    public boolean attended(UUID playerId) {
        return sides.containsKey(playerId);
    }

    public Optional<Side> sideOf(UUID playerId) {
        return Optional.ofNullable(sides.get(playerId));
    }

    public boolean hasScore() {
        return scoreEnteredAt != null;
    }
}
