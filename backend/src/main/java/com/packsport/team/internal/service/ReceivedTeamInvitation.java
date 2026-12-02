package com.packsport.team.internal.service;

import com.packsport.player.PlayerProfile;
import com.packsport.team.internal.model.Team;

import java.time.Instant;

/** An invitation a player received (#86): which team, and who invited them. */
public record ReceivedTeamInvitation(Team team, PlayerProfile invitedBy, Instant createdAt) {
}
