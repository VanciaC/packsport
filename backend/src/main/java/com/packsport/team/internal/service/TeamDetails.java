package com.packsport.team.internal.service;

import com.packsport.player.PlayerProfile;
import com.packsport.team.internal.model.Team;
import com.packsport.team.internal.model.TeamInvitation;

import java.util.List;
import java.util.Map;
import java.util.UUID;

/**
 * A team with what a page shows of it (#86): its members' profiles and, for its captain and managers, the
 * friends invited who have not answered yet and the token of the team's invitation link (US-08).
 *
 * @param profiles    the members and invited players, by id
 * @param pending     oldest first; empty unless the viewer is a captain
 * @param inviteToken null unless the viewer is a captain and the team has a link
 */
public record TeamDetails(Team team, Map<UUID, PlayerProfile> profiles, List<TeamInvitation> pending,
        String inviteToken) {

    public TeamDetails {
        profiles = Map.copyOf(profiles);
        pending = List.copyOf(pending);
    }
}
