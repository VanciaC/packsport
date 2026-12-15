package com.packsport.badge.internal.service.rule;

import com.packsport.badge.internal.model.BadgeFamily;
import org.springframework.stereotype.Component;

/** Feat, performance: a thousand goals. */
@Component
public class ThousandGoalsFeat extends Feat {

    public ThousandGoalsFeat() {
        super("THOUSAND_GOALS", "Mille et un buts", BadgeFamily.PERFORMANCE, 1000,
                "Marquer 1 000 buts");
    }

    @Override
    public int measure(PlayerRecord record) {
        return record.games().stream().mapToInt(PlayerRecord.Game::goals).sum();
    }
}
