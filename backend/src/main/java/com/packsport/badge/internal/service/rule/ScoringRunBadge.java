package com.packsport.badge.internal.service.rule;

import com.packsport.badge.internal.model.BadgeFamily;
import org.springframework.stereotype.Component;

/**
 * Performance: a goal in each of three matches in a row.
 */
@Component
public class ScoringRunBadge extends OneLevel {

    public ScoringRunBadge() {
        super("SCORING_RUN", "En série", BadgeFamily.PERFORMANCE,
                "Marquer 3 matchs de suite");
    }

    @Override
    boolean earned(PlayerRecord record) {
        return Games.longestRun(record.games(), game -> game.goals() > 0) >= 3;
    }
}
