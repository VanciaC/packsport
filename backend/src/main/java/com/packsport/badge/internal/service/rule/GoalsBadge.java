package com.packsport.badge.internal.service.rule;

import com.packsport.badge.internal.model.BadgeFamily;
import org.springframework.stereotype.Component;

import java.util.List;

/**
 * Spec §5, performance: 10, 50, 100 goals.
 */
@Component
public class GoalsBadge extends Levels {

    public GoalsBadge() {
        super("GOALS", "Buteur", BadgeFamily.PERFORMANCE, List.of(10, 50, 100),
                count -> "Marquer " + plural(count, "but", "buts"));
    }

    @Override
    public int measure(PlayerRecord record) {
        return record.games().stream().mapToInt(PlayerRecord.Game::goals).sum();
    }
}
