package com.packsport.badge.internal.service.rule;

import com.packsport.badge.internal.model.BadgeFamily;
import com.packsport.match.MatchResult;
import org.springframework.stereotype.Component;

/** Feat, performance: fifty matches in a row without a defeat. */
@Component
public class InvincibleFeat extends Feat {

    public InvincibleFeat() {
        super("INVINCIBLE", "Invincible", BadgeFamily.PERFORMANCE, 50,
                "Ne pas perdre 50 matchs de suite");
    }

    @Override
    public int measure(PlayerRecord record) {
        return Games.longestRun(record.games(), game -> game.result() != MatchResult.LOSS);
    }
}
