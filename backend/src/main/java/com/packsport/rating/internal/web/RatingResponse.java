package com.packsport.rating.internal.web;

import com.packsport.rating.internal.model.PlayerRating;

import java.time.Instant;
import java.util.Map;
import java.util.UUID;

/** JSON representation of a rating one player gave another. */
record RatingResponse(
        UUID matchId,
        UUID raterId,
        UUID ratedPlayerId,
        Map<String, Integer> scores,
        Instant createdAt,
        Instant updatedAt) {

    static RatingResponse from(PlayerRating rating) {
        return new RatingResponse(rating.getMatchId(), rating.getRaterId(), rating.getRatedId(),
                rating.getScores(), rating.getCreatedAt(), rating.getUpdatedAt());
    }
}
