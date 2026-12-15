package com.packsport.cosmetic.internal.model;

/** The families of badges, with the name the player reads. */
public enum Family {
    PROGRESSION("Progression"),
    REGULARITY("Régularité"),
    PERFORMANCE("Performances"),
    RECOGNITION("Reconnaissance"),
    COLLECTIVE("Collectif"),
    SECRET("Secrets");

    private final String label;

    Family(String label) {
        this.label = label;
    }

    public String label() {
        return label;
    }
}
