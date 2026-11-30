package com.packsport.rating.internal.service;

import com.packsport.match.MatchDirectory;
import com.packsport.match.MatchSummary;
import com.packsport.player.PlayerDirectory;
import com.packsport.rating.internal.model.PlayerRating;
import com.packsport.rating.internal.repository.PlayerRatingRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

@Service
@Transactional(readOnly = true)
public class RatingService {

    private final PlayerRatingRepository ratings;
    private final MatchDirectory matches;
    private final RatingCategories categories;
    private final PlayerDirectory players;

    public RatingService(
            PlayerRatingRepository ratings, MatchDirectory matches, RatingCategories categories, PlayerDirectory players) {
        this.ratings = ratings;
        this.matches = matches;
        this.categories = categories;
        this.players = players;
    }

    /**
     * Rates a teammate or an opponent after a match (US-20), or replaces the rating
     * already sent while rating is open. Every active category of the sport needs a
     * value, fair play included (rated apart from the radar, but in the same form).
     *
     * @param scores value per category code, 1 to 10 by half points
     * @return the saved rating, or empty if no match has this id
     * @throws IllegalArgumentException if a player did not attend (RG-01), the rater is a guest,
     *                                  the rater rates themselves (RG-03), a category is unknown
     *                                  or missing, or a value is outside the scale (RG-06)
     * @throws RatingClosedException    if the score is not entered yet or the window is over
     */
    @Transactional
    public Optional<PlayerRating> rate(UUID matchId, UUID raterId, UUID ratedId, Map<String, Double> scores) {
        return matches.findSummary(matchId).map(match -> {
            // RG-01: only players who attended rate and are rated.
            if (!match.attended(raterId)) {
                throw new IllegalArgumentException("Only players who attended the match can rate it");
            }
            // Guests have no account, so they can't call the API; checked anyway, it's a business rule.
            if (players.isGuest(raterId)) {
                throw new IllegalArgumentException("A guest cannot rate");
            }
            if (!match.attended(ratedId)) {
                throw new IllegalArgumentException("Player " + ratedId + " did not attend this match");
            }
            Instant now = Instant.now();
            checkOpen(match, now);
            categories.checkComplete(match.sportCode(), scores.keySet());

            // Like Laravel's updateOrCreate, with the entity's rules applied on both paths.
            return ratings.findByMatchIdAndRaterIdAndRatedId(matchId, raterId, ratedId)
                    .map(existing -> {
                        // Managed entity: Hibernate writes the change at commit, no save() needed.
                        existing.replaceScores(scores, now);
                        return existing;
                    })
                    .orElseGet(() -> ratings.save(new PlayerRating(matchId, match.sportCode(), raterId, ratedId, scores, now)));
        });
    }

    /**
     * What a player rated in a match, so the app can show who is left and prefill a change.
     *
     * @return empty if no match has this id
     */
    public Optional<GivenRatings> findGiven(UUID matchId, UUID raterId) {
        return matches.findSummary(matchId).map(match -> new GivenRatings(
                RatingWindow.closesAt(match.scoreEnteredAt()).orElse(null),
                RatingWindow.isOpen(match.scoreEnteredAt(), Instant.now()),
                ratings.findByMatchIdAndRaterIdOrderByUpdatedAt(matchId, raterId)));
    }

    private static void checkOpen(MatchSummary match, Instant now) {
        if (!match.hasScore()) {
            throw new RatingClosedException("Rating opens once the score is entered");
        }
        if (!RatingWindow.isOpen(match.scoreEnteredAt(), now)) {
            throw new RatingClosedException("Rating closed " + RatingWindow.DURATION.toHours()
                    + " hours after the score was entered");
        }
    }
}
