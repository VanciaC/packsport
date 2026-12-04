package com.packsport.match;

import java.util.Collection;
import java.util.Map;
import java.util.UUID;

/**
 * Gives the match module the crest and colour of the teams its sides came from (US-53, #175).
 * The team module implements it: the match module shows teams without depending on them, since
 * the team module already depends on this one (a dependency the other way would be a cycle).
 */
public interface TeamLooks {

    /** The look of each team that still exists, by id; a deleted team is left out. */
    Map<UUID, TeamLook> of(Collection<UUID> teamIds);
}
