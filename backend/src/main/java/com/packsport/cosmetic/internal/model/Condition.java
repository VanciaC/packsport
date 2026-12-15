package com.packsport.cosmetic.internal.model;

import com.packsport.badge.BadgeDirectory.UnlockedBadge;

import java.util.Arrays;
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
            return badges.stream().anyMatch(metal::reachedBy) ? 1 : 0;
        }
    }

    /** One badge at this level, or a higher one (#317). */
    record BadgeAt(String code, Metal metal) implements Condition {

        @Override
        public int measure(Collection<UnlockedBadge> badges) {
            return badges.stream().anyMatch(badge -> badge.code().equals(code) && metal.reachedBy(badge)) ? 1 : 0;
        }
    }

    /** Several badges at this level, or a higher one, in one family or in all of them (#317). */
    record SeveralAt(int count, Metal metal, Family family) implements Condition {

        @Override
        public int measure(Collection<UnlockedBadge> badges) {
            long reached = badges.stream()
                    .filter(badge -> family == null || badge.family().equals(family.name()))
                    .filter(metal::reachedBy)
                    .count();
            return (int) Math.min(count, reached);
        }

        @Override
        public int target() {
            return count;
        }
    }

    /** As many badges as one family holds, whichever family (#317). */
    record WholeFamily() implements Condition {

        @Override
        public int measure(Collection<UnlockedBadge> badges) {
            return Arrays.stream(Family.values())
                    .anyMatch(family -> new FamilySet(family, family.size()).met(badges)) ? 1 : 0;
        }
    }

    /** One way or another to the same piece (#317): either of two feats, two legends or a record. */
    record Either(Condition first, Condition second) implements Condition {

        @Override
        public int measure(Collection<UnlockedBadge> badges) {
            return first.met(badges) || second.met(badges) ? 1 : 0;
        }
    }

    /** Two things at once (#317). */
    record Both(Condition first, Condition second) implements Condition {

        @Override
        public int measure(Collection<UnlockedBadge> badges) {
            return (first.met(badges) ? 1 : 0) + (second.met(badges) ? 1 : 0);
        }

        @Override
        public int target() {
            return 2;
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
