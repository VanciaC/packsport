package com.packsport.team.internal.service;

import com.packsport.team.internal.model.TeamColor;

import java.util.UUID;

/**
 * Input for creating a team (US-07).
 *
 * @param color     null for no colour
 * @param createdBy the player creating the team; replaced by the logged-in player once authentication exists (#15)
 */
public record CreateTeam(String sportCode, String name, TeamColor color, UUID createdBy) {
}
