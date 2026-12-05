package com.packsport.match.internal.model;

import java.util.List;
import java.util.UUID;

/**
 * One side as entered when creating a match.
 *
 * @param name       free name, or null for the default one ("Team A" / "Team B")
 * @param playerIds  players present on this side
 * @param referentId player of this side who enters its stats and the score, or null to leave it to the creator
 * @param teamId     the team the side came from (US-53), or null for a side composed by hand
 * @param invited    players asked to join this side who have not answered yet (#269): they count
 *                   towards its size, so a played match can be recorded before they accept
 */
public record Lineup(String name, List<UUID> playerIds, UUID referentId, UUID teamId, int invited) {

    public Lineup(String name, List<UUID> playerIds, UUID referentId, UUID teamId) {
        this(name, playerIds, referentId, teamId, 0);
    }

    /** A side composed by hand. */
    public Lineup(String name, List<UUID> playerIds, UUID referentId) {
        this(name, playerIds, referentId, null);
    }

    /** A side composed by hand, without a referent. */
    public Lineup(String name, List<UUID> playerIds) {
        this(name, playerIds, null);
    }
}
