package com.packsport.rating;

import java.util.List;
import java.util.Map;
import java.util.OptionalDouble;
import java.util.Set;
import java.util.UUID;

/**
 * What the ratings say about a player in a sport (#56), as the badges read it. Values on the card's
 * scale, out of 10.
 *
 * @param byMatch        each match the player was rated in, by id: its own overall rating and
 *                       radar categories, empty while hidden (RG-09) or locked (RG-04)
 * @param distinctRaters players who rated them, every match together
 * @param ratedMatchIds  the matches in which the player rated at least one teammate
 * @param selfGaps       one per self-assessment, oldest first: how far it is, on average over the
 *                       radar categories, from what the others think today; a self-assessment
 *                       with nothing to compare to is left out
 */
public record RatingFacts(Map<UUID, MatchRating> byMatch, int distinctRaters, Set<UUID> ratedMatchIds,
        List<Double> selfGaps) {

    public RatingFacts {
        byMatch = Map.copyOf(byMatch);
        selfGaps = List.copyOf(selfGaps);
        ratedMatchIds = Set.copyOf(ratedMatchIds);
    }

    public static RatingFacts none() {
        return new RatingFacts(Map.of(), 0, Set.of(), List.of());
    }

    /**
     * @param categories by radar category code, in no particular order
     */
    public record MatchRating(OptionalDouble overall, Map<String, OptionalDouble> categories) {

        public MatchRating {
            categories = Map.copyOf(categories);
        }
    }
}
