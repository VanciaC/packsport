package com.packsport.rating.internal.service;

import com.packsport.sport.Side;

import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

/**
 * #244: rating closes before the end of its window once every player of the match who can rate
 * has finished. Pure functions, like {@link RatingUnlock}.
 * <p>
 * A player has finished when they rated or skipped ("Pas assez vu", US-21) every teammate, and
 * rated their own side (US-55). The opponents, the other side and the man of the match stay
 * optional, so they never hold the closure back. Guests have no account and cannot rate, and a
 * player who deleted their account can no longer rate or be rated: neither is waited for.
 */
public final class EarlyClosure {

    private EarlyClosure() {
    }

    /**
     * @param sides     the side of every player of the match
     * @param raters    the players who can rate: an account, not deleted
     * @param rateable  the players who can be rated: not deleted
     * @param handled   per rater, the players they rated or skipped
     * @param sideRated the raters who rated their own side
     * @return true when there is at least one rater and every rater has finished
     */
    public static boolean everyoneFinished(Map<UUID, Side> sides, Set<UUID> raters, Set<UUID> rateable,
            Map<UUID, Set<UUID>> handled, Set<UUID> sideRated) {
        return !raters.isEmpty() && stillRating(sides, raters, rateable, handled, sideRated).isEmpty();
    }

    /**
     * The raters who have not finished yet: whom the early closure waits for. The app shows them
     * ("Encore 2 joueurs"), so the others can remind them; never what anyone gave.
     *
     * @return the raters who have not finished, empty once everyone has
     */
    public static Set<UUID> stillRating(Map<UUID, Side> sides, Set<UUID> raters, Set<UUID> rateable,
            Map<UUID, Set<UUID>> handled, Set<UUID> sideRated) {
        return raters.stream()
                .filter(rater -> !hasFinished(rater, sides, rateable, handled.getOrDefault(rater, Set.of()),
                        sideRated.contains(rater)))
                .collect(Collectors.toSet());
    }

    /** Whether one rater has finished: their own side rated, and every rateable teammate dealt with. */
    static boolean hasFinished(UUID rater, Map<UUID, Side> sides, Set<UUID> rateable, Set<UUID> handled,
            boolean ownSideRated) {
        Side side = sides.get(rater);
        if (side == null || !ownSideRated) {
            return false;
        }
        return sides.entrySet().stream()
                .filter(entry -> entry.getValue() == side)
                .map(Map.Entry::getKey)
                .filter(teammate -> !teammate.equals(rater) && rateable.contains(teammate))
                .allMatch(handled::contains);
    }
}
