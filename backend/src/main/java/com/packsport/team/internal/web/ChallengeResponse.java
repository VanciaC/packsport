package com.packsport.team.internal.web;

import com.packsport.team.internal.model.TeamChallenge;
import com.packsport.team.internal.service.ChallengeView;

import java.time.Instant;
import java.util.UUID;

/**
 * A challenge between two teams (US-53).
 *
 * @param sentByName null if that player no longer exists
 * @param location   null when none was given; the center's name when one was picked
 * @param centerId   the center of the list (#89), or null
 * @param status     PENDING, ACCEPTED, DECLINED, or EXPIRED once kickoff passed without an answer
 * @param matchId    the match created on acceptance; null otherwise
 */
record ChallengeResponse(
        UUID id,
        TeamSummaryResponse challenger,
        TeamSummaryResponse challenged,
        UUID sentById,
        String sentByName,
        Instant playedAt,
        String location,
        UUID centerId,
        int playersPerSide,
        TeamChallenge.Status status,
        UUID matchId,
        Instant createdAt) {

    static ChallengeResponse from(ChallengeView view) {
        TeamChallenge challenge = view.challenge();
        return new ChallengeResponse(challenge.getId(), TeamSummaryResponse.from(view.challenger()),
                TeamSummaryResponse.from(view.challenged()), challenge.getSentBy(),
                view.sentBy() == null ? null : view.sentBy().displayName(), challenge.getPlayedAt(),
                challenge.getLocation(), challenge.getCenterId(), challenge.getPlayersPerSide(), view.status(), challenge.getMatchId(),
                challenge.getCreatedAt());
    }
}
