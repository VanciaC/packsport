package com.packsport.friend;

/** Where two players stand (#86), seen from one of them. */
public enum FriendStatus {
    /** Friends: they can invite each other to their teams and matches. */
    FRIEND,
    /** This player asked; the other has not answered. */
    REQUESTED,
    /** The other player asked; this one has not answered. */
    INCOMING,
    /** No link. */
    NONE
}
