package com.packsport.badge.internal.service.rule;

import com.packsport.badge.internal.model.BadgeFamily;
import org.springframework.stereotype.Component;

import java.util.stream.Collectors;

/**
 * Regularity: two matches in the same week.
 */
@Component
public class DoubleWeekBadge extends OneLevel {

    public DoubleWeekBadge() {
        super("DOUBLE_WEEK", "Boulimique", BadgeFamily.REGULARITY,
                "Jouer 2 matchs dans la même semaine");
    }

    @Override
    boolean earned(PlayerRecord record) {
        return record.games().stream().collect(Collectors.groupingBy(Games::week, Collectors.counting())).values().stream()
                .anyMatch(count -> count >= 2);
    }
}
