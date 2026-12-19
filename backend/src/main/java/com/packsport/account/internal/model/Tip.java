package com.packsport.account.internal.model;

/**
 * What the app explains once to each player (#371): the welcome tour after sign-up, then a tip
 * pointing at the element it explains, the first time its screen opens. Stored by name: a renamed
 * constant needs a migration.
 */
public enum Tip {
    /** The 3-4 steps after sign-up: play, rate the others, the card evolves, badges unlock. */
    WELCOME,
    /** "Mon Pack": the card and what makes it change. */
    CARD,
    /** The radar on the card: one branch per category. */
    RADAR,
    /** "Noter": one tap per player, refine on the radar. */
    RATE,
    /** The badges and how to unlock them. */
    BADGES
}
