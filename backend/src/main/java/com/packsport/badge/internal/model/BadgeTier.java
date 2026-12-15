package com.packsport.badge.internal.model;

import java.util.Optional;

/**
 * The six levels of a badge with levels (#56), from bronze to legend: every such badge has all six,
 * so "Légende" is always its top. Above them, the mythic level is kept for the feats (#316).
 */
public enum BadgeTier {
    BRONZE,
    SILVER,
    GOLD,
    PLATINUM,
    DIAMOND,
    LEGEND,
    MYTHIC;

    /** The metal of a level, from 1; empty for a badge with a single level, or no level yet. Never mythic. */
    public static Optional<BadgeTier> of(int level, int levels) {
        if (levels <= 1 || level < 1) {
            return Optional.empty();
        }
        return Optional.of(values()[Math.min(level, LEGEND.ordinal() + 1) - 1]);
    }
}
