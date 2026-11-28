package com.packsport.match.internal.web;

import com.packsport.match.internal.model.Match;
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
        Instant createdAt) {

    /** {@code name} is null when the side uses its default name; the apps translate it. */
    record SideResponse(String name, List<UUID> playerIds) {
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
                match.getCreatedAt());
    }

    private static SideResponse side(Match match, Side side) {
        return new SideResponse(match.sideName(side), match.playerIds(side));
    }
}
