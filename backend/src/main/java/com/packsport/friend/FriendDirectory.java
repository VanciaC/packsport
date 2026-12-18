package com.packsport.friend;

import com.packsport.friend.internal.model.Friendship;
import com.packsport.friend.internal.repository.FriendshipRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

/**
 * What other modules need to know about friends (#86): only friends can be invited to a team or
 * a match. The module's public API, like {@code PlayerDirectory}.
 */
@Service
@Transactional(readOnly = true)
public class FriendDirectory {

    private final FriendshipRepository friendships;

    public FriendDirectory(FriendshipRepository friendships) {
        this.friendships = friendships;
    }

    /** True once one of them asked and the other accepted. */
    public boolean areFriends(UUID a, UUID b) {
        return friendships.findPair(a, b).filter(Friendship::isAccepted).isPresent();
    }

    /** #358: everyone the player is linked to: friends, and requests sent or received. */
    public Set<UUID> linkedIds(UUID playerId) {
        return friendships.findAllOf(playerId).stream()
                .map(friendship -> friendship.other(playerId))
                .collect(java.util.stream.Collectors.toSet());
    }

    /** The player's friends, requests left out. */
    public Set<UUID> friendIds(UUID playerId) {
        return friendships.findAllOf(playerId).stream()
                .filter(Friendship::isAccepted)
                .map(friendship -> friendship.other(playerId))
                .collect(Collectors.toSet());
    }
}
