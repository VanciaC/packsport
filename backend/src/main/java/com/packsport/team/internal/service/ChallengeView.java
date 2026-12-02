package com.packsport.team.internal.service;

import com.packsport.player.PlayerProfile;
import com.packsport.team.internal.model.Team;
import com.packsport.team.internal.model.TeamChallenge;

/**
 * A challenge with what a page shows of it (US-53): both teams, who sent it, and its status now.
 *
 * @param sentBy null if that player no longer exists
 */
public record ChallengeView(TeamChallenge challenge, Team challenger, Team challenged, PlayerProfile sentBy,
        TeamChallenge.Status status) {
}
