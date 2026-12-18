package com.packsport.friend.internal.web;

import com.packsport.friend.internal.service.Friends;
import com.packsport.player.PlayerProfile;
import com.packsport.player.Sex;

import java.util.List;
import java.util.UUID;

/**
 * The logged-in player's friends and requests (#86), each list by name.
 *
 * @param incoming requests received, to accept or decline
 * @param outgoing requests sent, not answered yet
 * @param newlyAccepted #357: requests sent that were accepted since you last looked
 */
record FriendsResponse(List<FriendResponse> friends, List<FriendResponse> incoming, List<FriendResponse> outgoing,
        List<FriendResponse> newlyAccepted) {

    /**
     * @param photoUrl relative to the API; null if none
     * @param sex      null when not defined, for grammatical agreement
     */
    record FriendResponse(UUID playerId, String displayName, String handle, String photoUrl, Sex sex) {

        static FriendResponse from(PlayerProfile profile) {
            return new FriendResponse(profile.id(), profile.displayName(), profile.handle(), profile.photoUrl(),
                    profile.sex());
        }
    }

    static FriendsResponse from(Friends friends) {
        return new FriendsResponse(
                friends.friends().stream().map(FriendResponse::from).toList(),
                friends.incoming().stream().map(FriendResponse::from).toList(),
                friends.outgoing().stream().map(FriendResponse::from).toList(),
                friends.newlyAccepted().stream().map(FriendResponse::from).toList());
    }
}
