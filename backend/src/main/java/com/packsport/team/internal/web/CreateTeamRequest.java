package com.packsport.team.internal.web;

import com.packsport.team.internal.model.Team;
import com.packsport.team.internal.model.TeamColor;
import com.packsport.team.internal.service.CreateTeam;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.util.UUID;

/**
 * Request body for POST /api/teams. {@code color} is optional and must be one of
 * {@link TeamColor}, e.g. {@code "BLUE"}. The logged-in player creates the team and becomes captain.
 */
record CreateTeamRequest(
        @NotBlank String sportCode,
        @NotBlank @Size(max = Team.NAME_MAX_LENGTH) String name,
        TeamColor color) {

    CreateTeam toCommand(UUID createdBy) {
        return new CreateTeam(sportCode, name, color, createdBy);
    }
}
