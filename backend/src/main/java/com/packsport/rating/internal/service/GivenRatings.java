package com.packsport.rating.internal.service;

import com.packsport.rating.internal.model.PlayerRating;

import java.time.Instant;
import java.util.List;

/**
 * The ratings one player gave in one match.
 *
 * @param closesAt when rating closes; null while the score is not entered
 * @param open     true if the player can still rate or change a rating now
 * @param ratings  oldest change first
 */
public record GivenRatings(Instant closesAt, boolean open, List<PlayerRating> ratings) {

    public GivenRatings {
        ratings = List.copyOf(ratings);
    }
}
