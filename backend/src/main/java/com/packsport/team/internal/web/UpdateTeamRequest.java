package com.packsport.team.internal.web;

import com.packsport.team.internal.model.Team;
import com.packsport.team.internal.model.TeamColor;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/**
 * A captain's settings of the team (US-07): its name, and its colour, null for none.
 */
record UpdateTeamRequest(@NotBlank @Size(max = Team.NAME_MAX_LENGTH) String name, TeamColor color) {
}
