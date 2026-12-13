package com.packsport.rating.internal.model;

import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.Optional;

/**
 * The periods the player card can show (RG-18): only the ratings of matches played since the
 * start of the period count. Like a Laravel query scope ({@code ->where('played_at', '>=', $start)})
 * whose start depends on the period.
 */
public enum CardPeriod {

    /** Every match: the default card. */
    ALL_TIME,
    /** Since the 1st day of the sport's season start month (September in football). */
    SEASON,
    /** The last 30 days, rolling, compared with the 30 days before them (RG-17). */
    LAST_30_DAYS,
    /**
     * Only the latest match played in which the player was rated, compared with the one
     * before it. Chosen by match, not by date: {@link #start} does not apply.
     */
    LAST_MATCH,
    /**
     * One given match the player was rated in, compared with the one before it, like
     * {@link #LAST_MATCH}: a row of the card history (US-18). Asked for with the match's id.
     */
    MATCH;

    /** The periods the card history lists matches over (US-18): the others show one match. */
    public boolean spansMatches() {
        return this != LAST_MATCH && this != MATCH;
    }

    /**
     * Where days start and end for seasons. The MVP's players are in France; a per-player time
     * zone can come when the app opens to other countries.
     */
    public static final ZoneId ZONE = ZoneId.of("Europe/Paris");

    /**
     * RG-17: the evolution compares the card with what it was this long ago; also the length of
     * {@link #LAST_30_DAYS} and of the days it is compared with.
     */
    public static final Duration EVOLUTION_SPAN = Duration.ofDays(30);

    /**
     * The first instant counted, or empty for {@link #ALL_TIME}, {@link #LAST_MATCH} and
     * {@link #MATCH} (which pick their match from the ratings).
     *
     * @param seasonStartMonth month (1-12) whose 1st day starts a season, from the sport
     */
    public Optional<Instant> start(Instant now, int seasonStartMonth) {
        return switch (this) {
            case ALL_TIME, LAST_MATCH, MATCH -> Optional.empty();
            case LAST_30_DAYS -> Optional.of(now.minus(EVOLUTION_SPAN));
            case SEASON -> {
                LocalDate today = LocalDate.ofInstant(now, ZONE);
                LocalDate start = LocalDate.of(today.getYear(), seasonStartMonth, 1);
                // Before this year's start (e.g. in May for a September season): the season began last year.
                if (today.isBefore(start)) {
                    start = start.minusYears(1);
                }
                yield Optional.of(start.atStartOfDay(ZONE).toInstant());
            }
        };
    }
}
