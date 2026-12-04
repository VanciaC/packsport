package com.packsport.match;

import com.packsport.sport.Side;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;

/**
 * A match a team played as one of its sides, with a score (US-11): what the team's page adds up.
 *
 * @param side          the team's side
 * @param opponentName  the other side's free name; null when it uses the default name
 * @param opponentTeamId the other side's team; null for a side composed by hand
 * @param goalsFor      the team's goals, every period added up
 * @param goalsAgainst  the other side's goals
 * @param result        won, drawn or lost by the team, by the sport's rules
 * @param playerIds     who played on the team's side, guests included
 * @param goalsByPlayer the goals each of them scored; players without goals are left out
 */
public record TeamMatchResult(
        UUID matchId,
        Instant playedAt,
        Side side,
        String opponentName,
        UUID opponentTeamId,
        int goalsFor,
        int goalsAgainst,
        MatchResult result,
        List<UUID> playerIds,
        Map<UUID, Integer> goalsByPlayer) {

    public TeamMatchResult {
        playerIds = List.copyOf(playerIds);
        goalsByPlayer = Map.copyOf(goalsByPlayer);
    }
}
