package com.packsport.cosmetic.internal.model;

import com.packsport.badge.BadgeDirectory.UnlockedBadge;

import java.util.Collection;

/** What a card reward takes, read from the badges the player unlocked. */
public sealed interface Condition {

    /** How far the player is, up to {@link #target}. */
    int measure(Collection<UnlockedBadge> badges);

    default int target() {
        return 1;
    }

    default boolean met(Collection<UnlockedBadge> badges) {
        return measure(badges) >= target();
    }

    /** The default pieces: everyone has them. */
    record Always() implements Condition {

        @Override
        public int measure(Collection<UnlockedBadge> badges) {
            return 1;
        }
    }

    /** @param secret the badge is a secret one: its name is told only once unlocked (US-35) */
    record OneBadge(String code, boolean secret) implements Condition {

        @Override
        public int measure(Collection<UnlockedBadge> badges) {
            return badges.stream().anyMatch(badge -> badge.code().equals(code)) ? 1 : 0;
        }
    }

    /** A first badge at this level, or a higher one. */
    record FirstAt(Metal metal) implements Condition {

        @Override
        public int measure(Collection<UnlockedBadge> badges) {
            return badges.stream()
                    .filter(badge -> badge.tier() != null)
                    .anyMatch(badge -> Metal.valueOf(badge.tier()).compareTo(metal) >= 0) ? 1 : 0;
        }
    }

    /** Several badges of one family, whatever their level. */
    record FamilySet(Family family, int count) implements Condition {

        @Override
        public int measure(Collection<UnlockedBadge> badges) {
            long unlocked = badges.stream().filter(badge -> badge.family().equals(family.name())).count();
            return (int) Math.min(count, unlocked);
        }

        @Override
        public int target() {
            return count;
        }
    }
}
