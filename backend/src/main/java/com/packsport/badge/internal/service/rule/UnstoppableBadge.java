package com.packsport.badge.internal.service.rule;

import com.packsport.badge.internal.model.BadgeFamily;
import org.springframework.stereotype.Component;

/**
 * Recognition: man of the match three matches in a row.
 */
@Component
public class UnstoppableBadge extends OneLevel {

    public UnstoppableBadge() {
        super("UNSTOPPABLE", "Inarrêtable", BadgeFamily.RECOGNITION,
                "Être élu homme du match trois matchs de suite");
    }

    @Override
    boolean earned(PlayerRecord record) {
        return Games.longestRun(record.games(), PlayerRecord.Game::manOfTheMatch) >= 3;
    }
}
