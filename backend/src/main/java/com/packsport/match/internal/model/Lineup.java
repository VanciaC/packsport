package com.packsport.match.internal.model;

import java.util.List;
import java.util.UUID;

/**
 * One side as entered when creating a match.
 *
 * @param name       free name, or null for the default one ("Team A" / "Team B")
 * @param playerIds  players present on this side
 * @param referentId player of this side who enters its stats and the score, or null to leave it to the creator
 */
public record Lineup(String name, List<UUID> playerIds, UUID referentId) {

    /** A side without a referent. */
    public Lineup(String name, List<UUID> playerIds) {
        this(name, playerIds, null);
    }
}
