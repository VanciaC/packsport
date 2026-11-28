package com.packsport.team.internal.service;

import com.packsport.player.PlayerDirectory;
import com.packsport.sport.SportCatalog;
import com.packsport.sport.UnknownSportException;
import com.packsport.team.internal.model.Team;
import com.packsport.team.internal.repository.TeamRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Optional;
import java.util.Set;
import java.util.UUID;

@Service
@Transactional(readOnly = true)
public class TeamService {

    private final TeamRepository teams;
    private final SportCatalog sports;
    private final PlayerDirectory players;

    public TeamService(TeamRepository teams, SportCatalog sports, PlayerDirectory players) {
        this.teams = teams;
        this.sports = sports;
        this.players = players;
    }

    /**
     * Creates a team whose creator becomes captain (US-07).
     *
     * @throws UnknownSportException    if the sport is not active
     * @throws IllegalArgumentException if the creator is unknown or a guest, or the name is invalid
     */
    @Transactional
    public Team create(CreateTeam command) {
        sports.findActive(command.sportCode()).orElseThrow(() -> new UnknownSportException(command.sportCode()));
        if (command.createdBy() != null) {
            if (!players.findMissing(Set.of(command.createdBy())).isEmpty()) {
                throw new IllegalArgumentException("Unknown player: " + command.createdBy());
            }
            // Guests don't use the app (US-12): they can't manage a team.
            if (players.isGuest(command.createdBy())) {
                throw new IllegalArgumentException("A guest cannot create a team");
            }
        }
        return teams.save(new Team(command.sportCode(), command.name(), command.color(), command.createdBy()));
    }

    public Optional<Team> findById(UUID id) {
        return teams.findById(id);
    }

    public long count() {
        return teams.count();
    }
}
