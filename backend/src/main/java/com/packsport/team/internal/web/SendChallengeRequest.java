package com.packsport.team.internal.web;

import com.packsport.match.MatchScheduler;
import com.packsport.team.internal.service.SendChallenge;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.util.UUID;

/**
 * Body of POST /api/teams/{id}/challenges (US-53). {@code playersPerSide} is optional and
 * defaults to the sport's format; {@code location} is free text, replaced by the center's name when {@code centerId} picks one
 * of the list (#89).
 */
record SendChallengeRequest(
        @NotNull UUID opponentTeamId,
        @NotNull Instant playedAt,
        @Size(max = MatchScheduler.LOCATION_MAX_LENGTH) String location,
        UUID centerId,
        @Positive Integer playersPerSide) {

    SendChallenge toCommand(UUID teamId, UUID sentBy) {
        return new SendChallenge(teamId, sentBy, opponentTeamId, playedAt, location, centerId, playersPerSide);
    }
}
