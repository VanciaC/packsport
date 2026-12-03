package com.packsport.match.internal.web;

import com.packsport.match.internal.model.Match;
import com.packsport.match.internal.model.PlayerStat;
import com.packsport.sport.PeriodScore;
import com.packsport.sport.Side;

import java.time.Instant;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

/** JSON representation of a match returned by the API. */
record MatchResponse(
        UUID id,
        String sportCode,
        Instant playedAt,
        String location,
        UUID centerId,
        int playersPerSide,
        int maxSubstitutes,
        UUID createdBy,
        SideResponse sideA,
        SideResponse sideB,
        ScoreResponse score,
        List<PlayerStatsResponse> playerStats,
        Instant validatedAt,
        Instant validatesAt,
        Instant createdAt) {

    /**
     * {@code name} is null when the side uses its default name; the apps translate it.
     * {@code referentId} is null when the creator manages the side.
     */
    /** @param teamId the team the side came from (US-53); null for a side composed by hand */
    record SideResponse(String name, List<UUID> playerIds, UUID referentId, UUID teamId) {
    }

    /** Null in the response until somebody enters the score. */
    record ScoreResponse(List<PeriodScore> periods, UUID enteredBy, Instant enteredAt) {
    }

    /** Stats of one player, e.g. {@code {"GOALS": 2}}. Players without stats are not listed. */
    record PlayerStatsResponse(UUID playerId, Map<String, Integer> stats, UUID enteredBy, Instant enteredAt) {
    }

    static MatchResponse from(Match match) {
        return new MatchResponse(
                match.getId(),
                match.getSportCode(),
                match.getPlayedAt(),
                match.getLocation(),
                match.getCenterId(),
                match.getPlayersPerSide(),
                match.getMaxSubstitutes(),
                match.getCreatedBy(),
                side(match, Side.A),
                side(match, Side.B),
                match.score()
                        .map(score -> new ScoreResponse(score.periods(), match.getScoreEnteredBy(), match.getScoreEnteredAt()))
                        .orElse(null),
                playerStats(match),
                match.validatedAt(Instant.now()).orElse(null),
                match.validatesAt(),
                match.getCreatedAt());
    }

    private static SideResponse side(Match match, Side side) {
        return new SideResponse(match.sideName(side), match.playerIds(side), match.referentId(side),
                match.teamId(side));
    }

    // A player's stats are always entered together, so they share the same author and time.
    private static List<PlayerStatsResponse> playerStats(Match match) {
        return match.getStats().stream()
                .collect(Collectors.groupingBy(PlayerStat::getPlayerId))
                .values().stream()
                .map(stats -> {
                    PlayerStat first = stats.getFirst();
                    Map<String, Integer> values = stats.stream()
                            .collect(Collectors.toMap(PlayerStat::getStatCode, PlayerStat::getValue));
                    return new PlayerStatsResponse(first.getPlayerId(), values, first.getEnteredBy(), first.getEnteredAt());
                })
                .sorted(Comparator.comparing(PlayerStatsResponse::playerId))
                .toList();
    }
}
