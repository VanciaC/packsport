package com.packsport.rating.internal.service;

import java.math.BigDecimal;
import java.math.RoundingMode;

/**
 * How the player card shows the values of {@link RatingCalculator} (spec §4.3, US-29).
 * Display only: computed values stay on the 1 to 10 scale, so changing these rules
 * never needs a data migration.
 */
public final class CardScale {

    /** Like football card games, 100 stays out of reach. */
    public static final int MAX_CARD_RATING = 99;

    public static final int MAX_STARS = 5;

    private CardScale() {
    }

    /**
     * A 1-10 value out of 100: value × 10, rounded half up, capped at {@value #MAX_CARD_RATING}.
     * A median of 7.6 shows as 76, a perfect 10 as 99.
     */
    public static int toCardRating(double value) {
        // BigDecimal.valueOf reads the decimal form ("7.55"), so 7.55 gives 76, not 75:
        // with doubles, 7.55 * 10 is 75.49999...
        int rating = BigDecimal.valueOf(value).movePointRight(1).setScale(0, RoundingMode.HALF_UP).intValueExact();
        return Math.min(rating, MAX_CARD_RATING);
    }

    /**
     * A 1-10 value as stars out of {@value #MAX_STARS}, by half stars: value ÷ 2, rounded to the
     * nearest half star (half up). 8.6 shows as 4.5 stars, 8.4 as 4.
     */
    public static double toStars(double value) {
        // Half stars of value ÷ 2 are whole points of value: round the value, then halve it.
        BigDecimal points = BigDecimal.valueOf(value).setScale(0, RoundingMode.HALF_UP);
        return points.doubleValue() / 2;
    }
}
