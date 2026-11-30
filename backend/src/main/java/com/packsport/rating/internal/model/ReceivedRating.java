package com.packsport.rating.internal.model;

import com.packsport.rating.internal.service.RatingCalculator;

import java.util.Objects;
import java.util.UUID;

/**
 * One rating a player received from a teammate or opponent, in one category, for one match.
 *
 * @param value from {@link RatingCalculator#MIN_RATING} to {@link RatingCalculator#MAX_RATING} (RG-06)
 */
public record ReceivedRating(UUID matchId, UUID raterId, String categoryCode, double value) {

    public ReceivedRating {
        Objects.requireNonNull(matchId, "matchId");
        Objects.requireNonNull(raterId, "raterId");
        Objects.requireNonNull(categoryCode, "categoryCode");
        RatingCalculator.checkScale(value);
    }
}
