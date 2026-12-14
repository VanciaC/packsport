package com.packsport.badge.internal.model;

/** How a badge counts, so the apps write its progress: "6 / 10", "+0,3 / +0,5", "6,8 / 7,0". */
public enum BadgeUnit {
    /** Matches, goals, players... */
    COUNT,
    /** A rise of the rating, in tenths of a point: 5 is "+0,5". */
    GAIN,
    /** A rating, in tenths of a point: 75 is "7,5". */
    RATING
}
