package com.packsport.badge.internal.service.rule;

import com.packsport.badge.internal.model.BadgeFamily;
import org.springframework.stereotype.Component;

import java.util.List;

/**
 * Regularity: the longest run of weeks in a row with a match, 6 to 52.
 */
@Component
public class WeekStreakBadge extends Levels {

    public WeekStreakBadge() {
        super("WEEK_STREAK", "Increvable", BadgeFamily.REGULARITY, List.of(6, 8, 12, 16, 26, 52),
                weeks -> "Jouer " + weeks + " semaines d’affilée");
    }

    @Override
    public int measure(PlayerRecord record) {
        return Games.longestWeekRun(record.games());
    }
}
