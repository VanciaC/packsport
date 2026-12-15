package com.packsport.badge.internal.service.rule;

import com.packsport.badge.internal.model.BadgeFamily;
import com.packsport.match.MatchResult;
import org.springframework.stereotype.Component;

import java.util.List;

/**
 * Spec §5, performance: the longest run of matches without a defeat, 5 to 30.
 */
@Component
public class FortressBadge extends Levels {

    public FortressBadge() {
        super("FORTRESS", "Forteresse", BadgeFamily.PERFORMANCE, List.of(5, 8, 12, 16, 20, 30),
                count -> "Ne pas perdre " + count + " matchs de suite");
    }

    @Override
    public int measure(PlayerRecord record) {
        return Games.longestRun(record.games(), game -> game.result() != MatchResult.LOSS);
    }
}
