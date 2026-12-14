package com.packsport.badge.internal.model;

import java.util.Optional;

/**
 * The six levels of a badge with levels (#56), from bronze to legend, the best: every such badge
 * has all six, so "Légende" is always the top.
 */
public enum BadgeTier {
    BRONZE,
    SILVER,
    GOLD,
    PLATINUM,
    DIAMOND,
    LEGEND;

    /** The metal of a level, from 1; empty for a badge with a single level, or no level yet. */
    public static Optional<BadgeTier> of(int level, int levels) {
        if (levels <= 1 || level < 1) {
            return Optional.empty();
        }
        return Optional.of(values()[Math.min(level, values().length) - 1]);
    }
}
