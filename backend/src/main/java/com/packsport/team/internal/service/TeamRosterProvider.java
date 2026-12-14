package com.packsport.team.internal.service;

import com.packsport.match.TeamRosters;
import com.packsport.team.internal.model.Team;
import com.packsport.team.internal.model.TeamMember;
import com.packsport.team.internal.repository.TeamRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;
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

    @Override
    public Optional<Roster> find(UUID teamId) {
        return Optional.ofNullable(teamId).flatMap(teams::findById).map(team -> new Roster(
                team.getId(), team.getName(), team.getSportCode(),
                team.getMembers().stream().map(TeamMember::getPlayerId).toList(),
                team.getMembers().stream().filter(member -> member.getRole().manages())
                        .map(TeamMember::getPlayerId).toList()));
    }

    @Override
    public List<UUID> managedBy(UUID playerId) {
        return teams.findByMember(playerId).stream()
                .filter(team -> team.isManagedBy(playerId))
                .map(Team::getId)
                .toList();
    }
}
