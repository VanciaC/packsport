package com.packsport.friend.internal.service;

import com.packsport.player.PlayerProfile;

import java.util.List;

/**
 * A player's friends and requests (#86), each list by display name.
 *
 * @param friends  accepted on both sides
 * @param incoming requests the player received and has not answered
 * @param outgoing requests the player sent, not answered yet
 * @param newlyAccepted #357: requests the player sent that were accepted since they last looked
 */
public record Friends(List<PlayerProfile> friends, List<PlayerProfile> incoming, List<PlayerProfile> outgoing,
        List<PlayerProfile> newlyAccepted) {

    public Friends {
        friends = List.copyOf(friends);
        incoming = List.copyOf(incoming);
        outgoing = List.copyOf(outgoing);
        newlyAccepted = List.copyOf(newlyAccepted);
    }
}
