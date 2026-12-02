package com.packsport.rating.internal.service;

/**
 * RG-04 (US-23): a player sees what they received in a match once they have rated in it, so
 * that everybody is encouraged to rate. Pure functions, like {@link RatingCalculator}.
 * <p>
 * The lock only holds while the rating window is open: once it closes, the match counts
 * everywhere, even for a player who rated nobody, so a forgotten match does not leave a hole
 * in the card for ever. A guest has no account and can never rate, so nothing is locked for them.
 */
public final class RatingUnlock {

    /** Players to rate in a match before seeing one's own ratings of that match. */
    public static final int MIN_RATED = 2;

    private RatingUnlock() {
    }

    /**
     * How many players the player must rate: {@link #MIN_RATED}, or every player they can rate
     * when there are fewer (a two-a-side match leaves one teammate and two opponents, a one-a-side
     * match a single opponent).
     *
     * @param rateable the other players of the match, teammates and opponents
     */
    public static int required(int rateable) {
        return Math.max(0, Math.min(MIN_RATED, rateable));
    }

    /**
     * @param windowOpen whether the match can still be rated ({@link RatingWindow#isOpen})
     * @param guest      whether the player is a guest, who cannot rate
     * @param rated      players this player rated in the match; a player skipped as "not seen
     *                   enough" (US-21) does not count
     * @param rateable   the other players of the match
     */
    public static boolean isUnlocked(boolean windowOpen, boolean guest, int rated, int rateable) {
        return !windowOpen || guest || rated >= required(rateable);
    }
}
