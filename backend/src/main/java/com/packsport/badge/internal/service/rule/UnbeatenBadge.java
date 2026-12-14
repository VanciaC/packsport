package com.packsport.badge.internal.service.rule;

import com.packsport.badge.internal.model.BadgeFamily;
import com.packsport.match.MatchResult;
import org.springframework.stereotype.Component;

/**
 * Performance: ten matches in a row without a defeat.
 */
@Component
public class UnbeatenBadge extends OneLevel {

    public UnbeatenBadge() {
        super("UNBEATEN", "Invaincu", BadgeFamily.PERFORMANCE,
                "Ne pas perdre 10 matchs de suite");
    }

    @Override
    boolean earned(PlayerRecord record) {
        return Games.longestRun(record.games(), game -> game.result() != MatchResult.LOSS) >= 10;
    }
}
