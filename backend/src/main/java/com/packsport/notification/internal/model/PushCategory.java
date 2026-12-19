package com.packsport.notification.internal.model;

/**
 * What a push is about; the player turns each one off or on (#380). They follow the rows of
 * "Du nouveau !" on the home page.
 */
public enum PushCategory {
    /** Invitations, challenges, opponents, scores and stats to answer. */
    MATCHES,
    /** Teammates to rate, and the reminder before the rating window closes. */
    RATINGS,
    /** Friend requests, team invitations, accepted requests. */
    FRIENDS_AND_TEAMS,
    /** A new card or new ratings, badges and card rewards unlocked, stats corrected. */
    CARD_AND_BADGES
}
