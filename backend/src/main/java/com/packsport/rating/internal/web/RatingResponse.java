package com.packsport.rating.internal.web;

import com.packsport.rating.internal.model.PlayerRating;

import java.time.Instant;
import java.util.Map;
import java.util.UUID;

/**
 * JSON representation of a rating one player gave another.
 *
 * @param signed US-58: whether the rated player sees who gave it
 */
record RatingResponse(
        UUID matchId,
        UUID raterId,
        UUID ratedPlayerId,
        Map<String, Double> scores,
        boolean signed,
        Instant createdAt,
        Instant updatedAt) {

    static RatingResponse from(PlayerRating rating) {
        return new RatingResponse(rating.getMatchId(), rating.getRaterId(), rating.getRatedId(),
                rating.getScores(), rating.isSigned(), rating.getCreatedAt(), rating.getUpdatedAt());
    }
}
