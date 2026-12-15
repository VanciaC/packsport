package com.packsport.cosmetic.internal.model;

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
}
