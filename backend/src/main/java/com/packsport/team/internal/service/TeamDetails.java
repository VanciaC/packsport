package com.packsport.team.internal.service;

import com.packsport.player.PlayerProfile;
import com.packsport.team.internal.model.Team;
import com.packsport.team.internal.model.TeamInvitation;

import java.util.List;
import java.util.Map;
import java.util.UUID;

/**
 * A team with what a page shows of it (#86): its members' profiles and, for its captains, the
 * friends invited who have not answered yet.
 *
 * @param profiles the members and invited players, by id
 * @param pending  oldest first; empty unless the viewer is a captain
 */
public record TeamDetails(Team team, Map<UUID, PlayerProfile> profiles, List<TeamInvitation> pending) {

    public TeamDetails {
        profiles = Map.copyOf(profiles);
        pending = List.copyOf(pending);
    }
}
