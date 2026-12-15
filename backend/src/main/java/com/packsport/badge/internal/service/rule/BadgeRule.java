package com.packsport.badge.internal.service.rule;

import com.packsport.badge.internal.model.BadgeFamily;
import com.packsport.badge.internal.model.BadgeTier;
import com.packsport.badge.internal.model.BadgeUnit;

import java.util.List;
import java.util.Optional;

/**
 * One badge of the catalogue (spec §5, §7.8): adding a badge is adding a class. A badge has one
 * level or six (bronze, silver, gold, platinum, diamond, legend), each reached when
 * {@link #measure} gets to its threshold; a feat (#316) has one, the mythic one.
 */
public interface BadgeRule {

    /** Stable code, stored with what the players unlocked: never renamed. */
    String code();

    /**
     * What the showcase calls it: "Fidèle au poste". A badge with levels is also the title of a card
     * (#307): it names the player ("Imbattable"), not what they did ("Série de victoires"), in
     * words that suit a man or a woman.
     */
    String title();

    BadgeFamily family();

    /** The thresholds of the levels, ascending; a badge with one level has {@code List.of(1)}. */
    List<Integer> thresholds();

    /** What it takes to reach a threshold, in French: "Jouer 10 matchs". */
    String goal(int threshold);

    /** Where the player stands, in the unit of the thresholds; 0 or 1 for a badge with one level. */
    int measure(PlayerRecord record);

    /** How it counts, for the apps to write its progress. */
    default BadgeUnit unit() {
        return BadgeUnit.COUNT;
    }

    /** A secret badge shows nothing of itself until unlocked (US-35). */
    default boolean secret() {
        return false;
    }

    /** The code of the atout it unlocks for the card (US-56), or null. */
    default String atout() {
        return null;
    }

    /** A feat (#316): hard to reach, its only level is the mythic one. */
    default boolean mythic() {
        return false;
    }

    /** The tier of a level reached; empty for a badge with a single level, or no level yet. */
    default Optional<BadgeTier> tier(int level) {
        if (mythic()) {
            return level > 0 ? Optional.of(BadgeTier.MYTHIC) : Optional.empty();
        }
        return BadgeTier.of(level, thresholds().size());
    }

    /** The level reached by the player: 0 for none. */
    default int level(PlayerRecord record) {
        return levelAt(measure(record));
    }

    /** The level a measure is worth: how many thresholds it got to, 0 for none. */
    default int levelAt(int measure) {
        return (int) thresholds().stream().filter(threshold -> measure >= threshold).count();
    }
}
