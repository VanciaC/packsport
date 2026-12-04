package com.packsport.team.internal.service;

import com.packsport.match.MatchDirectory;
import com.packsport.match.TeamMatchResult;
import com.packsport.player.PlayerDirectory;
import com.packsport.player.PlayerProfile;
import com.packsport.rating.ManOfTheMatchDirectory;
import com.packsport.team.internal.repository.TeamRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

/** A team's page (US-11): its stats over the matches it played as a side, for its members only. */
@Service
@Transactional(readOnly = true)
public class TeamStatsService {

    private final TeamRepository teams;
    private final MatchDirectory matches;
    private final ManOfTheMatchDirectory manOfTheMatch;
    private final PlayerDirectory players;

    public TeamStatsService(TeamRepository teams, MatchDirectory matches, ManOfTheMatchDirectory manOfTheMatch,
            PlayerDirectory players) {
        this.teams = teams;
        this.matches = matches;
        this.manOfTheMatch = manOfTheMatch;
        this.players = players;
    }

    /**
     * The stats and the profiles of the players they name.
     *
     * @param profiles the top scorers and men of the match, by id
     */
    public record TeamPage(TeamStats stats, Map<UUID, PlayerProfile> profiles) {
    }

    /**
     * @return empty if no team has this id
     * @throws NotTeamMemberException if the viewer is not in the team
     */
    public Optional<TeamPage> statsOf(UUID teamId, UUID viewerId) {
        return teams.findById(teamId).map(team -> {
            if (!team.isMember(viewerId)) {
                throw new NotTeamMemberException();
            }
            List<TeamMatchResult> played = matches.playedByTeam(teamId);
            TeamStats stats = TeamStats.of(played,
                    manOfTheMatch.winnersOf(played.stream().map(TeamMatchResult::matchId).toList()));
            Set<UUID> named = new HashSet<>();
            stats.topScorers().forEach(leader -> named.add(leader.playerId()));
            stats.menOfTheMatch().forEach(leader -> named.add(leader.playerId()));
            return new TeamPage(stats, players.findProfiles(named));
        });
    }
}
