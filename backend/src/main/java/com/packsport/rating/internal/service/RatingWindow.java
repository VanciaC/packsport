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
}
