package com.packsport.rating.internal.service;

import com.packsport.rating.internal.model.PlayerRating;

import java.util.Collection;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

/**
 * RG-05 with signed ratings (US-58): in a match where some ratings are signed, a median shown
 * with exactly one anonymous rating would give it away, since the signed values are known. So
 * that lone anonymous rating counts nowhere until a second one comes; with none, or two and
 * more, everything counts.
 */
final class SignedRatings {

    private SignedRatings() {
    }

    /** The matches whose only anonymous rating waits for another one. */
    static Set<UUID> withheldMatches(Collection<PlayerRating> ratings) {
        Map<UUID, Map<Boolean, Long>> byMatch = ratings.stream()
                .collect(Collectors.groupingBy(PlayerRating::getMatchId,
                        Collectors.partitioningBy(PlayerRating::isSigned, Collectors.counting())));
        return byMatch.entrySet().stream()
                .filter(entry -> entry.getValue().get(true) > 0 && entry.getValue().get(false) == 1)
                .map(Map.Entry::getKey)
                .collect(Collectors.toSet());
    }
}
