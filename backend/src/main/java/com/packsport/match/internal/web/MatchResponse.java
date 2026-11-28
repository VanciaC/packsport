package com.packsport.match.internal.web;

import com.packsport.match.internal.model.Match;
import com.packsport.sport.PeriodScore;
import com.packsport.sport.Side;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

/** JSON representation of a match returned by the API. */
record MatchResponse(
        UUID id,
        String sportCode,
        Instant playedAt,
        String location,
        int playersPerSide,
        int maxSubstitutes,
        SideResponse sideA,
        SideResponse sideB,
        ScoreResponse score,
        Instant createdAt) {

    /** {@code name} is null when the side uses its default name; the apps translate it. */
    record SideResponse(String name, List<UUID> playerIds) {
    }

    /** Null in the response until somebody enters the score. */
    record ScoreResponse(List<PeriodScore> periods, UUID enteredBy, Instant enteredAt) {
    }

    static MatchResponse from(Match match) {
        return new MatchResponse(
                match.getId(),
                match.getSportCode(),
                match.getPlayedAt(),
                match.getLocation(),
                match.getPlayersPerSide(),
                match.getMaxSubstitutes(),
                side(match, Side.A),
                side(match, Side.B),
                match.score()
                        .map(score -> new ScoreResponse(score.periods(), match.getScoreEnteredBy(), match.getScoreEnteredAt()))
                        .orElse(null),
                match.getCreatedAt());
    }

    private static SideResponse side(Match match, Side side) {
        return new SideResponse(match.sideName(side), match.playerIds(side));
    }
}
