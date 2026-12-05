package com.packsport.match;

import com.packsport.sport.PeriodScore;
import com.packsport.sport.Side;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

/**
 * What other modules need to know about a match, without the entity.
 *
 * @param location       free text; null if none was given
 * @param sideAName      free name of side A; null when it uses the default name
 * @param sideBName      free name of side B; null when it uses the default name
 * @param scoreEnteredAt when the score was last entered; null while there is no score
 * @param score          the periods of the score; empty while there is no score
 * @param sides          side of every player who attended
 * @param sideATeamId    the team side A came from (US-53); null for a side composed by hand
 * @param sideBTeamId    same, for side B
 * @param ratingOpensAt  when rating opened (#269): once the match is validated with a score;
 *                       null before
 */
public record MatchSummary(
        UUID id,
        String sportCode,
        Instant playedAt,
        String location,
        String sideAName,
        String sideBName,
        Instant scoreEnteredAt,
        List<PeriodScore> score,
        Map<UUID, Side> sides,
        UUID sideATeamId,
        UUID sideBTeamId,
        Instant ratingOpensAt) {

    public MatchSummary {
        score = List.copyOf(score);
        sides = Map.copyOf(sides);
    }

    public boolean attended(UUID playerId) {
        return sides.containsKey(playerId);
    }

    public Optional<Side> sideOf(UUID playerId) {
        return Optional.ofNullable(sides.get(playerId));
    }

    /** The players of one side, in no particular order. */
    public List<UUID> playersOf(Side side) {
        return sides.entrySet().stream()
                .filter(entry -> entry.getValue() == side)
                .map(Map.Entry::getKey)
                .toList();
    }

    /** The team a side came from; null for a side composed by hand. */
    public UUID teamId(Side side) {
        return side == Side.A ? sideATeamId : sideBTeamId;
    }

    public boolean hasScore() {
        return scoreEnteredAt != null;
    }

    /** Validated with a score (#269): its players can rate each other. */
    public boolean isConfirmed() {
        return ratingOpensAt != null;
    }
}
