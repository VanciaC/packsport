package com.packsport.match.internal.service;

import com.packsport.match.internal.model.Match;
import com.packsport.match.internal.model.MatchInvitation;
import com.packsport.player.PlayerProfile;

/** An invitation a player received (US-54): the match, the side, and who invited them. */
public record ReceivedMatchInvitation(Match match, MatchInvitation invitation, PlayerProfile invitedBy) {
}
