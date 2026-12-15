package com.packsport.cosmetic.internal.model;

/** The families of badges, with the name the player reads. */
public enum Family {
    PROGRESSION("Progression", 12),
    REGULARITY("Régularité", 15),
    PERFORMANCE("Performances", 20),
    RECOGNITION("Reconnaissance", 16),
    COLLECTIVE("Collectif", 15),
    SECRET("Secrets", 11);

    private final String label;
    private final int size;

    Family(String label, int size) {
        this.label = label;
        this.size = size;
    }

    public String label() {
        return label;
    }

    /**
     * How many badges make the whole family (#317), feats left out. The number is written down, so a
     * badge added later takes a piece from nobody.
     */
    public int size() {
        return size;
    }
}
