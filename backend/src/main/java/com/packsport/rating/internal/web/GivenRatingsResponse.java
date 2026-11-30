package com.packsport.rating.internal.web;

import com.packsport.rating.internal.service.GivenRatings;

import java.time.Instant;
import java.util.List;

/**
 * The ratings the logged-in player gave in a match.
 *
 * @param closesAt null while the score is not entered
 * @param open     true if the player can still rate or change a rating
 */
record GivenRatingsResponse(Instant closesAt, boolean open, List<RatingResponse> ratings) {

    static GivenRatingsResponse from(GivenRatings given) {
        return new GivenRatingsResponse(given.closesAt(), given.open(),
                given.ratings().stream().map(RatingResponse::from).toList());
    }
}
