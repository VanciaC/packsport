package com.packsport.rating.internal.service;

import java.time.Instant;
import java.util.List;
import java.util.OptionalDouble;
import java.util.OptionalInt;

/**
 * A player's view of themselves next to the others' view (US-30), per radar category,
 * values on the 1 to 10 scale: the web layer converts them with {@link CardScale}.
 *
 * @param selfAssessedAt when the latest self-assessment was made; null if there is none
 * @param comment        its optional comment
 * @param ratedBy        distinct players behind the others' view
 * @param categories     radar categories in display order (RG-12)
 */
public record ViewComparison(
        String sportCode,
        Instant selfAssessedAt,
        String comment,
        int ratedBy,
        List<Line> categories) {

    public ViewComparison {
        categories = List.copyOf(categories);
    }

    /**
     * @param others the card value (RG-10); empty under three raters (RG-09)
     * @param self   the latest self-assessment's value; empty if there is none
     */
    public record Line(String code, String name, OptionalDouble others, OptionalInt self) {

        /**
         * Self minus others: positive when the player rates themselves higher than the others
         * do. Empty when one side is missing, since there is nothing to compare.
         */
        public OptionalDouble gap() {
            if (others.isEmpty() || self.isEmpty()) {
                return OptionalDouble.empty();
            }
            return OptionalDouble.of(self.getAsInt() - others.getAsDouble());
        }
    }
}
