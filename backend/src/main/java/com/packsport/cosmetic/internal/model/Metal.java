package com.packsport.cosmetic.internal.model;

import com.packsport.badge.BadgeDirectory.UnlockedBadge;

/** The levels of the badges, lowest first, with the name the player reads. */
public enum Metal {
    BRONZE("Bronze"),
    SILVER("Argent"),
    GOLD("Or"),
    PLATINUM("Platine"),
    DIAMOND("Diamant"),
    LEGEND("Légende"),
    MYTHIC("Mythique");

    private final String label;

    Metal(String label) {
        this.label = label;
    }

    public String label() {
        return label;
    }

    /** The badge is at this level, or a higher one; never for a badge with a single level. */
    public boolean reachedBy(UnlockedBadge badge) {
        return badge.tier() != null && valueOf(badge.tier()).compareTo(this) >= 0;
    }
}
