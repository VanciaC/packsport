package com.packsport.team.internal.web;

import com.packsport.media.ImageLibrary;
import com.packsport.team.internal.model.TeamColor;
import com.packsport.team.internal.service.ReceivedTeamInvitation;

import java.time.Instant;
import java.util.UUID;

/**
 * An invitation into a team the logged-in player has not answered (#86).
 *
 * @param invitedByName  the captain who invited; null if their profile is gone
 * @param invitedByPhotoUrl relative to the API; null if none
 */
record ReceivedTeamInvitationResponse(
        UUID teamId,
        String teamName,
        TeamColor color,
        String crestUrl,
        String sportCode,
        int memberCount,
        UUID invitedById,
        String invitedByName,
        String invitedByPhotoUrl,
        Instant createdAt) {

    static ReceivedTeamInvitationResponse from(ReceivedTeamInvitation invitation) {
        var team = invitation.team();
        var by = invitation.invitedBy();
        return new ReceivedTeamInvitationResponse(team.getId(), team.getName(), team.getColor(),
                ImageLibrary.urlOf(team.getCrestImageId()), team.getSportCode(),
                team.getMembers().size(), by == null ? null : by.id(), by == null ? null : by.displayName(),
                by == null ? null : by.photoUrl(), invitation.createdAt());
    }
}
