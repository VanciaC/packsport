package com.packsport.rating;

import com.packsport.player.Sex;
import com.packsport.rating.internal.service.CardNewsService;
import com.packsport.rating.internal.service.MatchToRate;
import com.packsport.rating.internal.service.RatingService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

/**
 * What the ratings have new for a player (#382), as "Du nouveau !" shows it: the teammates left to
 * rate, and what reached their card since they last looked. Read by the notification module, which
 * pushes what changed; rating opens and closes with the clock, so no action announces it.
 */
@Service
@Transactional(readOnly = true)
public class RatingNews {

    private final RatingService ratings;
    private final CardNewsService cardNews;

    RatingNews(RatingService ratings, CardNewsService cardNews) {
        this.ratings = ratings;
        this.cardNews = cardNews;
    }

    /**
     * A match the player can still rate, with teammates left.
     *
     * @param leftSexes the sex of each teammate left to rate, null when not said: for the wording
     */
    public record ToRate(UUID matchId, Instant closesAt, List<Sex> leftSexes) {

        public ToRate {
            leftSexes = Collections.unmodifiableList(new ArrayList<>(leftSexes));
        }

        public int left() {
            return leftSexes.size();
        }
    }

    /**
     * What reached a card since the last look.
     *
     * @param newMatchId      the match "Dernier match" now shows if it is another than at the last
     *                        look, else null
     * @param newRatings      ratings counted since the last look
     * @param seenRatingCount how many the card counted at the last look: changes at each look
     */
    public record CardChange(UUID newMatchId, int newRatings, int seenRatingCount) {
    }

    /** The open matches where the player has teammates left to rate, in every sport. */
    public List<ToRate> toRate(UUID playerId) {
        return ratings.findToRate(playerId).stream()
                .filter(match -> match.leftToRate() > 0)
                .map(match -> new ToRate(match.match().id(), match.closesAt(), match.teammates().stream()
                        .filter(MatchToRate.RateablePlayer::untouched)
                        .map(teammate -> teammate.profile().sex())
                        .toList()))
                .toList();
    }

    /** @return empty for an unknown player */
    public Optional<CardChange> cardChange(UUID playerId, String sportCode) {
        return cardNews.change(playerId, sportCode, Instant.now());
    }
}
