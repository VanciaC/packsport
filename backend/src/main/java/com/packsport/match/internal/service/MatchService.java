package com.packsport.match.internal.service;

import com.packsport.match.internal.model.Match;
import com.packsport.match.internal.repository.MatchRepository;
import com.packsport.player.PlayerDirectory;
import com.packsport.sport.Side;
import com.packsport.sport.SportCatalog;
import com.packsport.sport.SportConfig;
import com.packsport.sport.UnknownSportException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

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
     *
     * @throws UnknownSportException    if the sport is not active
     * @throws UnknownPlayersException  if a player id matches no player
     * @throws IllegalArgumentException if a match rule is broken
     */
    @Transactional
    public Match createPickup(CreatePickupMatch command) {
        SportConfig sport = sports.findActive(command.sportCode())
                .orElseThrow(() -> new UnknownSportException(command.sportCode()));

        // Built first: the entity rejects duplicates and oversized sides before we query players.
        Match match = new Match(
                sport.code(),
                command.playedAt(),
                command.location(),
                Optional.ofNullable(command.playersPerSide()).orElse(sport.playersPerSide()),
                Optional.ofNullable(command.maxSubstitutes()).orElse(sport.maxSubstitutes()),
                command.sideA(),
                command.sideB());

        Set<UUID> playerIds = Stream.of(Side.values())
                .flatMap(side -> match.playerIds(side).stream())
                .collect(Collectors.toSet());
        Set<UUID> missing = players.findMissing(playerIds);
        if (!missing.isEmpty()) {
            throw new UnknownPlayersException(missing);
        }
        return matches.save(match);
    }

    public Optional<Match> findById(UUID id) {
        return matches.findById(id);
    }

    public long count() {
        return matches.count();
    }
}
