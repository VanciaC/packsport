package com.packsport.match;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

/**
 * Tells the match module who belongs to a team (#269). A player of the team a side was filled
 * with is registered directly, like a friend: they chose to join that team. The team module
 * implements it, as for {@link TeamLooks}, to avoid a dependency cycle.
 */
public interface TeamRosters {

    /** The player is a member of the team, guests included; false if the team does not exist. */
    boolean isMember(UUID teamId, UUID playerId);

    /** A team as a match needs it (#270), or empty if no team has this id. */
    Optional<Roster> find(UUID teamId);

    /** The teams the player captains or manages (#270): they answer for them as an opponent. */
    List<UUID> managedBy(UUID playerId);

    /**
     * A team's name, sport and people (#270).
     *
     * @param memberIds  every member, guests included
     * @param managerIds the captain and the managers
     */
    record Roster(UUID id, String name, String sportCode, List<UUID> memberIds, List<UUID> managerIds) {

        public Roster {
            memberIds = List.copyOf(memberIds);
            managerIds = List.copyOf(managerIds);
        }

        public boolean isManagedBy(UUID playerId) {
            return managerIds.contains(playerId);
        }
    }
}
