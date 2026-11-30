package com.packsport.rating.internal.service;

import com.packsport.match.MatchDirectory;
import com.packsport.player.PlayerDirectory;
import com.packsport.rating.internal.model.CardPeriod;
import com.packsport.rating.internal.model.CategoryScore;
import com.packsport.rating.internal.model.PlayerRating;
import com.packsport.rating.internal.model.RatingSummary;
import com.packsport.rating.internal.model.ReceivedRating;
import com.packsport.rating.internal.repository.PlayerRatingRepository;
import com.packsport.sport.SportCatalog;
import com.packsport.sport.SportConfig;
import com.packsport.sport.UnknownSportException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.OptionalDouble;
import java.util.UUID;
import java.util.stream.Collectors;

/**
 * Builds the player card (US-29) from the ratings stored by {@link RatingService}. Nothing
 * is stored: the card is computed on each request from the ratings received in the sport.
 * Self-assessments are never read here: they don't count in the rating given by others (US-04).
 * A period keeps the matches played since its start (RG-18); each value comes with its
 * evolution over 30 days (RG-17), computed the same way without the matches of the last 30 days.
 */
@Service
@Transactional(readOnly = true)
public class PlayerCardService {

    /** The category rated apart from the radar (§4.1). */
    static final String FAIR_PLAY = "FAIR_PLAY";

    private final PlayerRatingRepository ratings;
    private final PlayerDirectory players;
    private final SportCatalog sports;
    private final MatchDirectory matches;

    public PlayerCardService(PlayerRatingRepository ratings, PlayerDirectory players, SportCatalog sports,
            MatchDirectory matches) {
        this.ratings = ratings;
        this.players = players;
        this.sports = sports;
        this.matches = matches;
    }

    /** The all-time card, the default one. */
    public Optional<PlayerCard> card(UUID playerId, String sportCode) {
        return card(playerId, sportCode, CardPeriod.ALL_TIME, Instant.now());
    }

    /**
     * @return the card over {@code period}, or empty if no player has this id
     * @throws UnknownSportException if the sport is not active
     */
    public Optional<PlayerCard> card(UUID playerId, String sportCode, CardPeriod period) {
        return card(playerId, sportCode, period, Instant.now());
    }

    Optional<PlayerCard> card(UUID playerId, String sportCode, CardPeriod period, Instant now) {
        SportConfig sport = sports.findActive(sportCode).orElseThrow(() -> new UnknownSportException(sportCode));
        return players.findProfile(playerId).map(profile -> {
            List<PlayerRating> all = ratings.findByRatedIdAndSportCode(playerId, sport.code());
            Map<UUID, Instant> playedAt = matches.playedAt(
                    all.stream().map(PlayerRating::getMatchId).collect(Collectors.toSet()));
            Optional<Instant> periodStart = period.start(now, sport.seasonStartMonth());

            // RG-18: the matches played since the start of the period.
            List<PlayerRating> received = all.stream()
                    .filter(rating -> periodStart.isEmpty() || !playedAt(rating, playedAt).isBefore(periodStart.get()))
                    .toList();
            // RG-17: the same card as it was 30 days ago, without the matches played since.
            Instant evolutionStart = now.minus(CardPeriod.EVOLUTION_SPAN);
            List<PlayerRating> before = received.stream()
                    .filter(rating -> playedAt(rating, playedAt).isBefore(evolutionStart))
                    .toList();

            Snapshot current = snapshot(sport, received);
            Snapshot earlier = snapshot(sport, before);

            List<SportConfig.Category> radar = sport.radarCategories();
            List<PlayerCard.Line> categories = new ArrayList<>();
            for (int i = 0; i < radar.size(); i++) {
                categories.add(line(radar.get(i), current.summary().categories().get(i),
                        earlier.summary().categories().get(i)));
            }
            PlayerCard.Line fairPlay = fairPlayCategory(sport)
                    .map(category -> line(category, current.fairPlay().orElseThrow(),
                            earlier.fairPlay().orElseThrow()))
                    .orElse(null);

            int ratedBy = (int) received.stream().map(PlayerRating::getRaterId).distinct().count();
            int matchesRated = (int) received.stream().map(PlayerRating::getMatchId).distinct().count();
            OptionalDouble overall = current.summary().overall();
            return new PlayerCard(profile, sport.code(), period, periodStart.orElse(null), ratedBy, matchesRated,
                    overall, RatingCalculator.change(overall, earlier.summary().overall()), categories, fairPlay);
        });
    }

    /** The scores of a set of ratings: radar categories and overall, and fair play. */
    private record Snapshot(RatingSummary summary, Optional<CategoryScore> fairPlay) {
    }

    private static Snapshot snapshot(SportConfig sport, List<PlayerRating> ratings) {
        List<ReceivedRating> values = ratings.stream()
                .flatMap(rating -> rating.toReceivedRatings().stream())
                .toList();
        // summarize keeps the order of the codes it gets, so index i matches radarCategories().get(i).
        RatingSummary summary = RatingCalculator.summarize(
                sport.radarCategories().stream().map(SportConfig.Category::code).toList(), values);
        Optional<CategoryScore> fairPlay = fairPlayCategory(sport)
                .map(category -> RatingCalculator.categoryScore(category.code(), values));
        return new Snapshot(summary, fairPlay);
    }

    private static Optional<SportConfig.Category> fairPlayCategory(SportConfig sport) {
        return sport.ratingCategories().stream()
                .filter(category -> !category.inRadar() && category.code().equals(FAIR_PLAY))
                .findFirst();
    }

    /** Matches are never deleted (ratings reference them); should one be missing, it counts as an old match. */
    private static Instant playedAt(PlayerRating rating, Map<UUID, Instant> playedAt) {
        return playedAt.getOrDefault(rating.getMatchId(), Instant.EPOCH);
    }

    private static PlayerCard.Line line(SportConfig.Category category, CategoryScore score, CategoryScore before) {
        return new PlayerCard.Line(category.code(), category.name(), score.raterCount(), score.value(),
                RatingCalculator.change(score.value(), before.value()));
    }
}
