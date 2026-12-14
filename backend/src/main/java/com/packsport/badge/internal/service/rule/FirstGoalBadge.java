package com.packsport.badge.internal.service.rule;

import com.packsport.badge.internal.model.BadgeFamily;
import org.springframework.stereotype.Component;

/**
 * Spec §5, performance: the first goal.
 */
@Component
public class FirstGoalBadge extends OneLevel {

    public FirstGoalBadge() {
        super("FIRST_GOAL", "Premier but", BadgeFamily.PERFORMANCE,
                "Marquer un but");
    }

    @Override
    boolean earned(PlayerRecord record) {
        return record.games().stream().anyMatch(game -> game.goals() > 0);
    }
}
