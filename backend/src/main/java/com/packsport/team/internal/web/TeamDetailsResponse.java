package com.packsport.team.internal.web;

import com.packsport.media.ImageLibrary;
import com.packsport.player.PlayerProfile;
import com.packsport.player.Sex;
import com.packsport.team.internal.model.Team;
import com.packsport.team.internal.model.TeamColor;
import com.packsport.team.internal.model.TeamRole;
import com.packsport.team.internal.service.TeamDetails;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

/**
 * A team as the logged-in player sees it (#86): its members with their names, and for a captain
 * the friends invited who have not answered and the team's invitation link (US-08).
 *
 * @param crestUrl    relative to the API; null without a crest (#175)
 * @param myRole      CAPTAIN or MEMBER; null if the player is not in the team
 * @param invited     empty unless the player is a captain
 * @param inviteToken the token of the link the app opens at /join/{token}; null unless the player
 *                    is a captain and the team has a link
 */
record TeamDetailsResponse(
        UUID id,
        String sportCode,
        String name,
        String handle,
        TeamColor color,
        String crestUrl,
        TeamRole myRole,
        List<MemberResponse> members,
        List<InvitedResponse> invited,
        String inviteToken) {

    /**
     * @param photoUrl relative to the API; null if none
     * @param guest    a player without the app, added by name by a captain
     */
    /**
     * @param position the position code in the team's sport ("FORWARD"...), as the player's card
     *                 shows it (US-03); null if none or hidden
     */
    record MemberResponse(UUID playerId, String displayName, String handle, String photoUrl, Sex sex, boolean guest,
            TeamRole role, Instant joinedAt, String position) {
    }

    record InvitedResponse(UUID playerId, String displayName, String handle, String photoUrl, Sex sex,
            Instant invitedAt) {
    }

    static TeamDetailsResponse from(TeamDetails details, UUID viewerId) {
        Team team = details.team();
        return new TeamDetailsResponse(team.getId(), team.getSportCode(), team.getName(), team.handle(), team.getColor(),
                ImageLibrary.urlOf(team.getCrestImageId()),
                team.getMembers().stream()
                        .filter(member -> member.getPlayerId().equals(viewerId))
                        .map(member -> member.getRole())
                        .findFirst().orElse(null),
                team.getMembers().stream()
                        .flatMap(member -> profile(details, member.getPlayerId()).stream()
                                .map(profile -> new MemberResponse(profile.id(), profile.displayName(),
                                        profile.handle(), profile.photoUrl(), profile.sex(), profile.guest(), member.getRole(),
                                        member.getJoinedAt(), profile.cardPosition(team.getSportCode()))))
                        .toList(),
                details.pending().stream()
                        .flatMap(invitation -> profile(details, invitation.getPlayerId()).stream()
                                .map(profile -> new InvitedResponse(profile.id(), profile.displayName(),
                                        profile.handle(), profile.photoUrl(), profile.sex(),
                                        invitation.getCreatedAt())))
                        .toList(),
                details.inviteToken());
    }

    private static Optional<PlayerProfile> profile(TeamDetails details, UUID playerId) {
        return Optional.ofNullable(details.profiles().get(playerId));
    }
}
