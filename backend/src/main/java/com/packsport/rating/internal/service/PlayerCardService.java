package com.packsport.rating.internal.service;

import com.packsport.player.PlayerDirectory;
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

import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

/**
 * Builds the player card (US-29) from the ratings stored by {@link RatingService}. Nothing
 * is stored: the card is computed on each request from the ratings received in the sport.
 * Self-assessments are never read here: they don't count in the rating given by others (US-04).
 */
@Service
@Transactional(readOnly = true)
public class PlayerCardService {

    /** The category rated apart from the radar (§4.1), shown as stars on the card. */
    static final String FAIR_PLAY = "FAIR_PLAY";

    private final PlayerRatingRepository ratings;
    private final PlayerDirectory players;
    private final SportCatalog sports;

    public PlayerCardService(PlayerRatingRepository ratings, PlayerDirectory players, SportCatalog sports) {
        this.ratings = ratings;
        this.players = players;
        this.sports = sports;
    }

    /**
     * @return the card, or empty if no player has this id
     * @throws UnknownSportException if the sport is not active
     */
    public Optional<PlayerCard> card(UUID playerId, String sportCode) {
        SportConfig sport = sports.findActive(sportCode).orElseThrow(() -> new UnknownSportException(sportCode));
        return players.findProfile(playerId).map(profile -> {
            List<PlayerRating> received = ratings.findByRatedIdAndSportCode(playerId, sport.code());
            List<ReceivedRating> values = received.stream()
                    .flatMap(rating -> rating.toReceivedRatings().stream())
                    .toList();

            List<SportConfig.Category> radar = sport.radarCategories();
            RatingSummary summary = RatingCalculator.summarize(
                    radar.stream().map(SportConfig.Category::code).toList(), values);
            // summarize keeps the order of the codes it gets, so index i matches radar.get(i).
            List<PlayerCard.Line> categories = new ArrayList<>();
            for (int i = 0; i < radar.size(); i++) {
                categories.add(line(radar.get(i), summary.categories().get(i)));
            }
            PlayerCard.Line fairPlay = sport.ratingCategories().stream()
                    .filter(category -> !category.inRadar() && category.code().equals(FAIR_PLAY))
                    .findFirst()
                    .map(category -> line(category, RatingCalculator.categoryScore(category.code(), values)))
                    .orElse(null);

            int ratedBy = (int) received.stream().map(PlayerRating::getRaterId).distinct().count();
            int matchesRated = (int) received.stream().map(PlayerRating::getMatchId).distinct().count();
            return new PlayerCard(profile, sport.code(), ratedBy, matchesRated, summary.overall(), categories,
                    fairPlay);
        });
    }

    private static PlayerCard.Line line(SportConfig.Category category, CategoryScore score) {
        return new PlayerCard.Line(category.code(), category.name(), score.raterCount(), score.value());
    }
}
