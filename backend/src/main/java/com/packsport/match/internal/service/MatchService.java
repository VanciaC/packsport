package com.packsport.match.internal.service;

import com.packsport.center.CenterDirectory;
import com.packsport.center.CenterSummary;
import com.packsport.match.internal.model.Lineup;
import com.packsport.match.internal.model.Match;
import com.packsport.match.internal.repository.MatchRepository;
import com.packsport.player.PlayerDirectory;
import com.packsport.sport.InvalidScoreException;
import com.packsport.sport.InvalidStatsException;
import com.packsport.sport.SportCatalog;
import com.packsport.sport.SportConfig;
import com.packsport.sport.SportRules;
import com.packsport.sport.UnknownSportException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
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
    private final CenterDirectory centers;

    public MatchService(MatchRepository matches, SportCatalog sports, PlayerDirectory players,
            CenterDirectory centers) {
        this.matches = matches;
        this.sports = sports;
        this.players = players;
        this.centers = centers;
    }

    /**
     * Creates a match between players chosen directly, without teams (US-19).
     * The format defaults to the sport's configuration, must be one the sport allows
     * (US-13), and is copied into the match.
     * Guests named on each side are created as players without an account (US-12).
     *
     * @throws UnknownSportException    if the sport is not active
     * @throws UnknownPlayersException  if a player id, the creator included, matches no player
     * @throws IllegalArgumentException if the format is not allowed, a match rule is broken,
     *                                  the creator or a referent is a guest, or no center has the id
     */
    @Transactional
    public Match createPickup(CreatePickupMatch command) {
        // An inactive center is accepted: the team challenge that picked it may be a week old.
        Optional<CenterSummary> center = Optional.ofNullable(command.centerId()).map(id -> centers.find(id)
                .orElseThrow(() -> new IllegalArgumentException("No center has the id " + id)));
        SportConfig sport = sports.findActive(command.sportCode())
                .orElseThrow(() -> new UnknownSportException(command.sportCode()));

        int playersPerSide = Optional.ofNullable(command.playersPerSide()).orElse(sport.playersPerSide());
        if (!sport.allowsFormat(playersPerSide)) {
            throw new IllegalArgumentException(playersPerSide + " players per side is not a format of "
                    + sport.code() + ", choose one of " + sport.formats());
        }

        Set<UUID> existingIds = Stream.of(command.sideA(), command.sideB())
                .flatMap(side -> side.playerIds().stream())
                .collect(Collectors.toCollection(LinkedHashSet::new));
        if (command.createdBy() != null) {
            existingIds.add(command.createdBy());
        }
        Set<UUID> missing = players.findMissing(existingIds);
        if (!missing.isEmpty()) {
            throw new UnknownPlayersException(missing);
        }
        // Guests don't use the app (US-12): they can't manage a match.
        if (command.createdBy() != null && players.isGuest(command.createdBy())) {
            throw new IllegalArgumentException("A guest cannot create a match");
        }
        Stream.of(command.sideA(), command.sideB())
                .map(SideEntry::referentId)
                .filter(referentId -> referentId != null && players.isGuest(referentId))
                .findAny()
                .ifPresent(referentId -> {
                    throw new IllegalArgumentException("A guest cannot be a side referent");
                });

        // Guests are saved in this transaction: if the match breaks a rule below,
        // the exception rolls them back with it.
        Match match = new Match(
                sport.code(),
                command.playedAt(),
                command.location(),
                playersPerSide,
                Optional.ofNullable(command.maxSubstitutes()).orElse(sport.maxSubstitutes()),
                command.createdBy(),
                toLineup(command.sideA()),
                toLineup(command.sideB()));
        center.ifPresent(found -> match.playAt(found.id(), found.label()));
        return matches.save(match);
    }

    private Lineup toLineup(SideEntry side) {
        List<UUID> playerIds = new ArrayList<>(side.playerIds());
        side.guestNames().forEach(name -> playerIds.add(players.registerGuest(name)));
        return new Lineup(side.name(), playerIds, side.referentId(), side.teamId());
    }

    /**
     * Enters or replaces the final score of a match (US-15). Only a side's manager
     * (its referent, or the creator) can do it.
     *
     * @return the updated match, or empty if no match has this id
     * @throws InvalidScoreException    if the score is not possible in the match's sport
     * @throws InvalidStatsException    if stats already entered don't fit the new score (fix them first)
     * @throws IllegalArgumentException if the player manages no side or the match is not played yet
     */
    @Transactional
    public Optional<Match> recordScore(UUID matchId, RecordScore command) {
        return matches.findById(matchId).map(match -> {
            SportRules rules = sports.rulesFor(match.getSportCode());
            rules.validate(command.score());
            rules.validateStatTotals(command.score(), match.statTotals());
            // Each player's stats must still fit a lower score (their goals and assists).
            match.statsByPlayer().forEach((player, stats) ->
                    rules.validatePlayerStats(command.score(), match.sideOf(player).orElseThrow(), stats));
            // No save() needed: the match is managed, Hibernate writes the changes at commit.
            match.recordScore(command.score(), command.enteredBy(), Instant.now());
            return match;
        });
    }

    /**
     * Enters or replaces the stats of one player (US-17), after the score. Only the
     * manager of the player's side (its referent, or the creator) can do it.
     *
     * @return the updated match, or empty if no match has this id
     * @throws InvalidStatsException    if a stat is unknown for the sport, a required one is missing,
     *                                  or the side's totals exceed what the score allows
     * @throws IllegalArgumentException if the player did not attend, the author does not manage
     *                                  the player's side, the score is missing or a value is negative
     */
    @Transactional
    public Optional<Match> recordPlayerStats(UUID matchId, UUID playerId, RecordPlayerStats command) {
        return matches.findById(matchId).map(match -> {
            SportConfig sport = sports.findActive(match.getSportCode())
                    .orElseThrow(() -> new UnknownSportException(match.getSportCode()));
            Set<String> knownCodes = sport.stats().stream().map(SportConfig.Stat::code).collect(Collectors.toSet());
            Set<String> unknownCodes = new LinkedHashSet<>(command.stats().keySet());
            unknownCodes.removeAll(knownCodes);
            if (!unknownCodes.isEmpty()) {
                throw new InvalidStatsException("Unknown stats for " + sport.code() + ": " + unknownCodes);
            }

            SportRules rules = sports.rulesFor(match.getSportCode());
            rules.validatePlayerStats(command.stats());
            // Against the side's score when there is one; the match refuses stats without it.
            match.score().ifPresent(score -> match.sideOf(playerId).ifPresent(side ->
                    rules.validatePlayerStats(score, side, command.stats())));
            // The match checks the totals with the sport's rule before changing anything.
            match.recordPlayerStats(playerId, command.stats(), command.enteredBy(), Instant.now(),
                    rules::validateStatTotals);
            return match;
        });
    }

    /**
     * US-16: the creator validates the score and the stats of a match; nothing changes after.
     *
     * @return the validated match, or empty if no match has this id
     * @throws IllegalArgumentException if the player is not the creator or there is no score yet
     * @throws com.packsport.match.MatchValidatedException if it is already validated
     */
    @Transactional
    public Optional<Match> validate(UUID matchId, UUID by) {
        return matches.findById(matchId).map(match -> {
            match.validate(by, Instant.now());
            return match;
        });
    }

    /**
     * US-16: the creator deletes a leisure match, validated or not, to recreate it. Its players
     * present, stats and the ratings given on it go with it: the database cascades from the
     * match (match_player, match_player_stat, player_rating).
     *
     * @return false if no match has this id
     * @throws NotMatchCreatorException if the player is not the creator
     */
    @Transactional
    public boolean delete(UUID matchId, UUID by) {
        return matches.findById(matchId).map(match -> {
            if (!match.getCreatedBy().equals(by)) {
                throw new NotMatchCreatorException();
            }
            matches.delete(match);
            // Written now, inside the transaction: the cascades of the database run here.
            matches.flush();
            return true;
        }).orElse(false);
    }

    /** "Mes matchs" (US-13): the matches the player played in or created, latest first. */
    public List<Match> findPlayedOrCreatedBy(UUID playerId) {
        return matches.findPlayedOrCreatedBy(playerId);
    }

    public Optional<Match> findById(UUID id) {
        return matches.findById(id);
    }

    public long count() {
        return matches.count();
    }
}
