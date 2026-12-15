package com.packsport.badge.internal.service;

import com.packsport.badge.internal.service.rule.BadgeRule;

import java.time.Instant;

/**
 * A badge of the catalogue as one player stands with it (US-35).
 *
 * @param level      the level reached, 0 while locked
 * @param measure    where the player stands, in the unit of the thresholds
 * @param unlockedAt when the current level was reached; null while locked
 * @param share      the percentage of players at this level or above, or who have the badge at all
 *                   while locked (#316); null while there are too few players
 * @param isNew      unlocked (or a level up) since the player last looked at their badges
 */
public record BadgeView(BadgeRule rule, int level, int measure, Instant unlockedAt, boolean isNew, Double share) {

    public boolean unlocked() {
        return level > 0;
    }

    /** The next threshold to reach, or null at the top level. */
    public Integer next() {
        return level < rule.thresholds().size() ? rule.thresholds().get(level) : null;
    }
}
