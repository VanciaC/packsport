package com.packsport.team;

import com.packsport.match.MatchDirectory;
import com.packsport.team.internal.model.Team;
import com.packsport.team.internal.repository.TeamRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

/**
 * Public entry point of the team module for the badges (#56): the teams a player is in, how long
 * for, and how many verified matches each played.
 */
@Service
@Transactional(readOnly = true)
public class TeamMemberships {

    private final TeamRepository teams;
    private final MatchDirectory matches;

    public TeamMemberships(TeamRepository teams, MatchDirectory matches) {
        this.teams = teams;
        this.matches = matches;
    }

    /** The player's teams in a sport, guests' teams included. */
    public List<Membership> of(UUID playerId, String sportCode) {
        return teams.findByMember(playerId).stream()
                .filter(team -> team.getSportCode().equals(sportCode))
                .map(team -> new Membership(team.getId(), team.isCaptain(playerId), joinedAt(team, playerId),
                        matches.playedByTeam(team.getId()).size()))
                .toList();
    }

    private static Instant joinedAt(Team team, UUID playerId) {
        return team.getMembers().stream()
                .filter(member -> member.getPlayerId().equals(playerId))
                .findFirst()
                .orElseThrow()
                .getJoinedAt();
    }

    /**
     * @param captain         the player wears the armband
     * @param verifiedMatches the team's matches with a score that count in its record (#270)
     */
    public record Membership(UUID teamId, boolean captain, Instant joinedAt, int verifiedMatches) {
    }
}
