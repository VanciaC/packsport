package com.packsport.team.internal.service;

import com.packsport.match.TeamRosters;
import com.packsport.team.internal.repository.TeamRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

/** Who belongs to a team, for the match module (#269). */
@Service
@Transactional(readOnly = true)
class TeamRosterProvider implements TeamRosters {

    private final TeamRepository teams;

    TeamRosterProvider(TeamRepository teams) {
        this.teams = teams;
    }

    @Override
    public boolean isMember(UUID teamId, UUID playerId) {
        return teamId != null && teams.findById(teamId).map(team -> team.isMember(playerId)).orElse(false);
    }
}
