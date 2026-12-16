package com.packsport.rating.internal.service;

import com.packsport.match.MatchDirectory;
import com.packsport.match.MatchSummary;
import com.packsport.player.BadgeTitles.BadgeTitle;
import com.packsport.player.CardLooks;
import com.packsport.player.CardLooks.CardLook;
import com.packsport.player.PlayerDirectory;
import com.packsport.player.PlayerProfile;
import com.packsport.rating.internal.model.PlayerRating;
import com.packsport.rating.internal.model.ReceivedRating;
import com.packsport.rating.internal.repository.PlayerRatingRepository;
import com.packsport.rating.internal.repository.PlayerRatingRepository.RatedCount;
import com.packsport.sport.SportCatalog;
import com.packsport.sport.SportConfig;
import com.packsport.sport.UnknownSportException;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.Collection;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.OptionalDouble;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

/**
 * The cards of several players in small (US-73, #331): what a list draws of them, read together.
 * The overall rating is the one of their all-time card ({@link PlayerCardService}), with the same
 * matches left out: the locked ones (RG-04) and the lone anonymous ratings (RG-05).
 */
@Service
@Transactional(readOnly = true)
public class MiniCardService {

    private final PlayerRatingRepository ratings;
    private final PlayerDirectory players;
    private final SportCatalog sports;
    private final MatchDirectory matches;
    private final RatingWindows windows;
    private final CardTitles titles;
    private final ObjectProvider<CardLooks> looks;

    public MiniCardService(PlayerRatingRepository ratings, PlayerDirectory players, SportCatalog sports,
            MatchDirectory matches, RatingWindows windows, CardTitles titles, ObjectProvider<CardLooks> looks) {
        this.ratings = ratings;
        this.players = players;
        this.sports = sports;
        this.matches = matches;
        this.windows = windows;
        this.titles = titles;
        this.looks = looks;
    }

    /**
     * @param overall empty while too few players rated them (RG-09)
     * @param title   null without one
     */
    public record MiniCard(PlayerProfile player, OptionalDouble overall, BadgeTitle title, CardLook look) {
    }

    /**
     * The cards of these players, in the order asked; a guest has no card, an unknown player neither.
     *
     * @throws UnknownSportException if the sport is not active
     */
    public List<MiniCard> cards(Collection<UUID> playerIds, String sportCode, Instant now) {
        SportConfig sport = sports.findActive(sportCode).orElseThrow(() -> new UnknownSportException(sportCode));
        Map<UUID, PlayerProfile> profiles = players.findProfiles(playerIds);
        List<PlayerProfile> shown = playerIds.stream().distinct()
                .map(profiles::get)
                .filter(profile -> profile != null && !profile.guest())
                .toList();
        if (shown.isEmpty()) {
            return List.of();
        }
        Set<UUID> ids = shown.stream().map(PlayerProfile::id).collect(Collectors.toSet());
        Map<UUID, List<PlayerRating>> received = ratings.findReceived(ids, sport.code()).stream()
                .collect(Collectors.groupingBy(PlayerRating::getRatedId));
        Map<UUID, Set<UUID>> locked = lockedMatches(ids, sport.code(), now);
        Map<UUID, BadgeTitle> titleOf = titles.of(sport, shown);
        Map<UUID, CardLook> lookOf = looks.getObject().ofPlayers(ids, sport.code());
        return shown.stream()
                .map(player -> new MiniCard(player,
                        overall(sport, received.getOrDefault(player.id(), List.of()),
                                locked.getOrDefault(player.id(), Set.of())),
                        titleOf.get(player.id()), lookOf.get(player.id())))
                .toList();
    }

    private static OptionalDouble overall(SportConfig sport, List<PlayerRating> received, Set<UUID> locked) {
        List<PlayerRating> unlocked = received.stream()
                .filter(rating -> !locked.contains(rating.getMatchId()))
                .toList();
        Set<UUID> withheld = SignedRatings.withheldMatches(unlocked);
        List<ReceivedRating> values = unlocked.stream()
                .filter(rating -> rating.isSigned() || !withheld.contains(rating.getMatchId()))
                .flatMap(rating -> rating.toReceivedRatings().stream())
                .toList();
        return RatingCalculator.summarize(
                sport.radarCategories().stream().map(SportConfig.Category::code).toList(), values).overall();
    }

    /** RG-04: by player, the matches they can still rate and have not rated enough players in. */
    private Map<UUID, Set<UUID>> lockedMatches(Set<UUID> playerIds, String sportCode, Instant now) {
        List<MatchSummary> open = matches
                .findAttendedRatingOpenedAfter(playerIds, now.minus(RatingWindow.DURATION)).stream()
                .filter(match -> match.sportCode().equals(sportCode))
                .filter(match -> windows.isOpen(match, now))
                .toList();
        if (open.isEmpty()) {
            return Map.of();
        }
        Map<UUID, Map<UUID, Long>> rated = ratings.countRated(open.stream().map(MatchSummary::id).toList()).stream()
                .collect(Collectors.groupingBy(RatedCount::matchId,
                        Collectors.toMap(RatedCount::raterId, RatedCount::rated)));
        Map<UUID, Set<UUID>> locked = new HashMap<>();
        for (MatchSummary match : open) {
            Map<UUID, Long> byRater = rated.getOrDefault(match.id(), Map.of());
            for (UUID player : match.sides().keySet()) {
                int count = byRater.getOrDefault(player, 0L).intValue();
                if (playerIds.contains(player)
                        && !RatingUnlock.isUnlocked(true, false, count, match.sides().size() - 1)) {
                    locked.computeIfAbsent(player, _ -> new HashSet<>()).add(match.id());
                }
            }
        }
        return locked;
    }
}
