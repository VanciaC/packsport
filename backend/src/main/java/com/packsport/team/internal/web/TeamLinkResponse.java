package com.packsport.team.internal.web;

import com.packsport.media.ImageLibrary;
import com.packsport.player.PlayerProfile;
import com.packsport.team.internal.model.Team;
import com.packsport.team.internal.model.TeamColor;
import com.packsport.team.internal.service.TeamLinkPreview;

/**
 * The page of a team's invitation link (US-08), open without an account: enough to know which
 * team one joins, never its members' details.
 *
 * @param handle      "Les Bleus#X4K"
 * @param captainName null if the captain's profile is gone
 * @param memberCount guests included
 */
record TeamLinkResponse(String sportCode, String name, String handle, TeamColor color, String crestUrl,
        String captainName,
        int memberCount) {

    static TeamLinkResponse from(TeamLinkPreview preview) {
        Team team = preview.team();
        PlayerProfile captain = preview.captain();
        return new TeamLinkResponse(team.getSportCode(), team.getName(), team.handle(), team.getColor(),
                ImageLibrary.urlOf(team.getCrestImageId()),
                captain == null ? null : captain.displayName(), team.getMembers().size());
    }
}
