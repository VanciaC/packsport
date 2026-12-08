package com.packsport.match;

import java.util.UUID;

/**
 * Tells the match module who belongs to a team (#269). A player of the team a side was filled
 * with is registered directly, like a friend: they chose to join that team. The team module
 * implements it, as for {@link TeamLooks}, to avoid a dependency cycle.
 */
public interface TeamRosters {

    /** The player is a member of the team, guests included; false if the team does not exist. */
    boolean isMember(UUID teamId, UUID playerId);
}
