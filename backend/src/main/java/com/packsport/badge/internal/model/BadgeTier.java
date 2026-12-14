package com.packsport.badge.internal.model;

import java.util.Optional;

/**
 * The metal of a badge's level (spec §5): bronze, then silver, gold, and platinum for the
 * families with four levels (10 / 25 / 50 / 100 matches).
 */
public enum BadgeTier {
    BRONZE,
    SILVER,
    GOLD,
    PLATINUM;

    /** The metal of a level, from 1; empty for a badge with a single level, or no level yet. */
    public static Optional<BadgeTier> of(int level, int levels) {
        if (levels <= 1 || level < 1) {
            return Optional.empty();
        }
        return Optional.of(values()[Math.min(level, values().length) - 1]);
    }
}
