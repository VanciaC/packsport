package com.packsport.match.internal.service;

import java.util.List;
import java.util.UUID;

/**
 * One side as entered by the match creator.
 *
 * @param name       free name, or null for the default one ("Team A" / "Team B")
 * @param playerIds  existing players present on this side, guests from earlier matches included
 * @param guestNames new guests to create, players who don't use the app (US-12)
 * @param referentId one of {@code playerIds}, not a guest, who enters this side's stats and the score;
 *                   null to leave it to the match creator (US-17)
 * @param teamId     the team the side came from (US-53), or null for a side composed by hand
 */
public record SideEntry(String name, List<UUID> playerIds, List<String> guestNames, UUID referentId,
        UUID teamId) {

    public SideEntry {
        playerIds = playerIds == null ? List.of() : List.copyOf(playerIds);
        guestNames = guestNames == null ? List.of() : List.copyOf(guestNames);
    }

    /** A side composed by hand. */
    public SideEntry(String name, List<UUID> playerIds, List<String> guestNames, UUID referentId) {
        this(name, playerIds, guestNames, referentId, null);
    }

    /** A side without a referent. */
    public SideEntry(String name, List<UUID> playerIds, List<String> guestNames) {
        this(name, playerIds, guestNames, null);
    }

    /** A side made of existing players only, without a referent. */
    public static SideEntry of(String name, List<UUID> playerIds) {
        return new SideEntry(name, playerIds, List.of());
    }
}
