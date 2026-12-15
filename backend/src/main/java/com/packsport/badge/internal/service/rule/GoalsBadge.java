package com.packsport.badge.internal.service.rule;

import com.packsport.badge.internal.model.BadgeFamily;
import org.springframework.stereotype.Component;

import java.util.List;

/**
 * Spec §5, performance: goals, 10 to 500.
 */
@Component
public class GoalsBadge extends Levels {

    public GoalsBadge() {
        super("GOALS", "Machine à buts", BadgeFamily.PERFORMANCE, List.of(10, 25, 50, 100, 200, 500),
                count -> "Marquer " + plural(count, "but", "buts"));
    }

    @Override
    public int measure(PlayerRecord record) {
        return record.games().stream().mapToInt(PlayerRecord.Game::goals).sum();
    }
}
