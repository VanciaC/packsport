package com.packsport.rating.internal.service;

import java.time.Duration;
import java.time.Instant;
import java.util.Optional;

/**
 * When players can rate a match (US-20): from the moment the score is entered, for
 * {@link #DURATION}. Ratings can be changed until it closes.
 * <p>
 * The window starts again if the score is entered again: a correction of the score
 * usually means the match is still fresh in everybody's mind.
 * <p>
 * #244: it closes earlier once every player with an account has finished ({@link EarlyClosure}).
 * The overloads that take {@code closedEarlyAt} apply it; the services get it through
 * {@link RatingWindows}.
 */
public final class RatingWindow {

    public static final Duration DURATION = Duration.ofHours(72);

    private RatingWindow() {
    }

    /** When rating closes, or empty while there is no score (rating not open yet). */
    public static Optional<Instant> closesAt(Instant scoreEnteredAt) {
        return Optional.ofNullable(scoreEnteredAt).map(start -> start.plus(DURATION));
    }

    /** True from the moment the score is entered (included) until the window ends (excluded). */
    public static boolean isOpen(Instant scoreEnteredAt, Instant now) {
        return scoreEnteredAt != null
                && !now.isBefore(scoreEnteredAt)
                && now.isBefore(scoreEnteredAt.plus(DURATION));
    }

    /**
     * When rating closes: at {@code closedEarlyAt} if everyone finished before the end of the
     * window (#244), else at the end of the window. Empty while there is no score.
     */
    public static Optional<Instant> closesAt(Instant scoreEnteredAt, Instant closedEarlyAt) {
        return closesAt(scoreEnteredAt)
                .map(end -> closedEarlyAt != null && closedEarlyAt.isBefore(end) ? closedEarlyAt : end);
    }

    /** Like {@link #isOpen(Instant, Instant)}, and closed from {@code closedEarlyAt} when given (#244). */
    public static boolean isOpen(Instant scoreEnteredAt, Instant closedEarlyAt, Instant now) {
        return isOpen(scoreEnteredAt, now) && (closedEarlyAt == null || now.isBefore(closedEarlyAt));
    }
}
