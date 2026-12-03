package com.packsport.player;

import java.util.UUID;

/**
 * US-06: one part of what the app keeps about a player, for the export they download before
 * deleting their account (the GDPR's right to data portability). Each module that holds personal
 * data implements it as a Spring bean; the export collects every bean, so the module that builds
 * the file depends on none of them, like a Laravel tagged service.
 */
public interface PersonalDataSection {

    /** The key of this part in the export, e.g. {@code "matches"}. */
    String name();

    /** Where this part comes in the export: lower first. */
    int order();

    /**
     * What this module keeps about the player, as records, lists and maps that turn into JSON.
     * Never what would give away another player's anonymous rating (RG-05).
     */
    Object export(UUID playerId);
}
