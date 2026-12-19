package com.packsport.friend;

import java.util.UUID;

/**
 * What a friend request tells the other player (#382), published once the change is committed.
 * The notification module listens and pushes it; the friend module never knows who listens.
 */
public sealed interface FriendNotice {

    /** {@code requesterId} asked {@code addresseeId} to be friends. */
    record Requested(UUID requesterId, UUID addresseeId) implements FriendNotice {
    }

    /** {@code accepterId} accepted the request {@code requesterId} had sent. */
    record Accepted(UUID accepterId, UUID requesterId) implements FriendNotice {
    }
}
