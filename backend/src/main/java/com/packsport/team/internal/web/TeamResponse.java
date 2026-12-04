package com.packsport.team.internal.web;

import com.packsport.media.ImageLibrary;
import com.packsport.team.internal.model.Team;
import com.packsport.team.internal.model.TeamColor;
import com.packsport.team.internal.model.TeamRole;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

/**
 * JSON representation of a team returned by the API. {@code color} is null when none was chosen;
 * {@code handle} is "Les Bleus#X4K", the full handle that finds the team (US-53).
 */
record TeamResponse(
        UUID id,
        String sportCode,
        String name,
        String handle,
        TeamColor color,
        String crestUrl,
        UUID createdBy,
        List<MemberResponse> members,
        Instant createdAt) {

    record MemberResponse(UUID playerId, TeamRole role, Instant joinedAt) {
    }

    static TeamResponse from(Team team) {
        return new TeamResponse(
                team.getId(),
                team.getSportCode(),
                team.getName(),
                team.handle(),
                team.getColor(),
                ImageLibrary.urlOf(team.getCrestImageId()),
                team.getCreatedBy(),
                team.getMembers().stream()
                        .map(member -> new MemberResponse(member.getPlayerId(), member.getRole(), member.getJoinedAt()))
                        .toList(),
                team.getCreatedAt());
    }
}
