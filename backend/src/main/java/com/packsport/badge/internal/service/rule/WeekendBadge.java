package com.packsport.badge.internal.service.rule;

import com.packsport.badge.internal.model.BadgeFamily;
import org.springframework.stereotype.Component;

/**
 * Regularity: 10 matches on a Saturday or a Sunday.
 */
@Component
public class WeekendBadge extends OneLevel {

    public WeekendBadge() {
        super("WEEKEND", "Guerrier du week-end", BadgeFamily.REGULARITY,
                "Jouer 10 matchs le samedi ou le dimanche");
    }

    @Override
    boolean earned(PlayerRecord record) {
        return record.games().stream()
                .filter(game -> Games.local(game).getDayOfWeek().getValue() >= 6)
                .count() >= 10;
    }
}
