package com.packsport.team.internal.web;

import com.packsport.media.ImageLibrary;
import com.packsport.team.internal.model.Team;
import com.packsport.team.internal.model.TeamColor;

import java.util.UUID;

/**
 * A team as another team sees it (US-53): enough to recognise it, never its members' details.
 *
 * @param handle      "Les Bleus#X4K"
 * @param crestUrl    relative to the API; null without a crest (#175)
 * @param memberCount guests included
 */
record TeamSummaryResponse(UUID id, String sportCode, String name, String handle, TeamColor color,
        String crestUrl, int memberCount) {

    static TeamSummaryResponse from(Team team) {
        return new TeamSummaryResponse(team.getId(), team.getSportCode(), team.getName(), team.handle(),
                team.getColor(), ImageLibrary.urlOf(team.getCrestImageId()), team.getMembers().size());
    }
}
