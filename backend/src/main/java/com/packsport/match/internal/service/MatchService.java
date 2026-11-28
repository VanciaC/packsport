package com.packsport.match.internal.service;

import com.packsport.match.internal.model.Lineup;
import com.packsport.match.internal.model.Match;
import com.packsport.match.internal.repository.MatchRepository;
import com.packsport.player.PlayerDirectory;
import com.packsport.sport.SportCatalog;
import com.packsport.sport.SportConfig;
import com.packsport.sport.UnknownSportException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;
import java.util.stream.Stream;

@Service
@Transactional(readOnly = true)
public class MatchService {

    private final MatchRepository matches;
    private final SportCatalog sports;
    private final PlayerDirectory players;

    public MatchService(MatchRepository matches, SportCatalog sports, PlayerDirectory players) {
        this.matches = matches;
        this.sports = sports;
        this.players = players;
    }

    /**
     * Creates a match between players chosen directly, without teams (US-19).
     * The format defaults to the sport's configuration and is copied into the match.
     * Guests named on each side are created as players without an account (US-12).
     *
     * @throws UnknownSportException    if the sport is not active
     * @throws UnknownPlayersException  if a player id matches no player
     * @throws IllegalArgumentException if a match rule is broken
     */
    @Transactional
    public Match createPickup(CreatePickupMatch command) {
        SportConfig sport = sports.findActive(command.sportCode())
                .orElseThrow(() -> new UnknownSportException(command.sportCode()));

        Set<UUID> existingIds = Stream.of(command.sideA(), command.sideB())
                .flatMap(side -> side.playerIds().stream())
                .collect(Collectors.toCollection(LinkedHashSet::new));
        Set<UUID> missing = players.findMissing(existingIds);
        if (!missing.isEmpty()) {
            throw new UnknownPlayersException(missing);
        }

        // Guests are saved in this transaction: if the match breaks a rule below,
        // the exception rolls them back with it.
        Match match = new Match(
                sport.code(),
                command.playedAt(),
                command.location(),
                Optional.ofNullable(command.playersPerSide()).orElse(sport.playersPerSide()),
                Optional.ofNullable(command.maxSubstitutes()).orElse(sport.maxSubstitutes()),
                toLineup(command.sideA()),
                toLineup(command.sideB()));
        return matches.save(match);
    }

    private Lineup toLineup(SideEntry side) {
        List<UUID> playerIds = new ArrayList<>(side.playerIds());
        side.guestNames().forEach(name -> playerIds.add(players.registerGuest(name)));
        return new Lineup(side.name(), playerIds);
    }

    public Optional<Match> findById(UUID id) {
        return matches.findById(id);
    }

    public long count() {
        return matches.count();
    }
}
