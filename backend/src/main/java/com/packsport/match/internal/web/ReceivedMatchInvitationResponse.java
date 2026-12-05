package com.packsport.match.internal.web;

import com.packsport.match.internal.model.Match;
import com.packsport.match.internal.service.ReceivedMatchInvitation;
import com.packsport.sport.Side;

import java.time.Instant;
import java.util.UUID;

/**
 * An invitation to a match the logged-in player can still answer (US-54).
 *
 * @param sideName       null when the side uses its default name
 * @param invitedByName  null if the inviter's profile is gone
 * @param invitedByPhotoUrl relative to the API; null if none
 * @param played         sent once the match was played (#269): "As-tu joué ce match ?"
 * @param expiresAt      when it can no longer be answered
 */
record ReceivedMatchInvitationResponse(
        UUID matchId,
        String sportCode,
        Instant playedAt,
        String location,
        Side side,
        String sideName,
        UUID invitedById,
        String invitedByName,
        String invitedByPhotoUrl,
        Instant createdAt,
        boolean played,
        Instant expiresAt) {

    static ReceivedMatchInvitationResponse from(ReceivedMatchInvitation received) {
        Match match = received.match();
        var by = received.invitedBy();
        Side side = received.invitation().getSide();
        return new ReceivedMatchInvitationResponse(match.getId(), match.getSportCode(), match.getPlayedAt(),
                match.getLocation(), side, match.sideName(side), by == null ? null : by.id(),
                by == null ? null : by.displayName(), by == null ? null : by.photoUrl(),
                received.invitation().getCreatedAt(), received.invitation().isAfterPlay(match),
                received.invitation().expiresAt(match));
    }
}
