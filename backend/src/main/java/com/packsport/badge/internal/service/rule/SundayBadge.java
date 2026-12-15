package com.packsport.badge.internal.service.rule;

import com.packsport.badge.internal.model.BadgeFamily;
import org.springframework.stereotype.Component;

import java.time.DayOfWeek;
import java.util.List;

/**
 * Spec §5, regularity: matches played on a Sunday, in Paris time.
 */
@Component
public class SundayBadge extends Levels {

    public SundayBadge() {
        super("SUNDAY", "As du dimanche", BadgeFamily.REGULARITY, List.of(5, 10, 25, 50, 100, 200),
                count -> "Jouer " + plural(count, "match", "matchs") + " le dimanche");
    }

    @Override
    public int measure(PlayerRecord record) {
        return Games.count(record, game -> Games.local(game).getDayOfWeek() == DayOfWeek.SUNDAY);
    }
}
