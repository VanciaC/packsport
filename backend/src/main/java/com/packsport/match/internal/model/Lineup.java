package com.packsport.match.internal.model;

import java.util.List;
import java.util.UUID;

/**
 * One side as entered when creating a match.
 *
 * @param name      free name, or null for the default one ("Team A" / "Team B")
 * @param playerIds players present on this side
 */
public record Lineup(String name, List<UUID> playerIds) {
}
