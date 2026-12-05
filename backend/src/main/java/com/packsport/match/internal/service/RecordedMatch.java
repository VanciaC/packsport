package com.packsport.match.internal.service;

import com.packsport.match.internal.model.Match;
import com.packsport.match.internal.model.MatchInvitation;

import java.util.List;

/**
 * A match recorded from "Enregistrer un match" (#269), with the invitations sent to the players
 * who must accept before they are in it.
 */
public record RecordedMatch(Match match, List<MatchInvitation> invited) {

    public RecordedMatch {
        invited = List.copyOf(invited);
    }
}
