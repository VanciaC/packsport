package com.packsport.rating.internal.service;

import java.math.BigDecimal;
import java.math.RoundingMode;

/**
 * How the player card shows the values of {@link RatingCalculator} (spec §4.3 v0.3, US-29):
 * out of 10 with one decimal, fair play included. Display only: computed values keep their
 * full precision, so changing this rule never needs a data migration.
 */
public final class CardScale {

    private CardScale() {
    }

    /**
     * A value rounded to one decimal, half up: a mean of medians of 7.55 shows as 7.6, 7.54 as 7.5.
     * Also used for a gap between two views, which can be negative: -1.15 shows as -1.2.
     */
    public static double toCardValue(double value) {
        // BigDecimal.valueOf reads the decimal form ("7.55"), so 7.55 gives 7.6, not 7.5:
        // with doubles, 7.55 is 7.54999...
        return BigDecimal.valueOf(value).setScale(1, RoundingMode.HALF_UP).doubleValue();
    }
}
