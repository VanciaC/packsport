package com.packsport.badge.internal.service.rule;

import com.packsport.badge.internal.model.BadgeFamily;
import org.springframework.stereotype.Component;

/**
 * Spec §5, recognition: man of the match in two of the player's matches in a row.
 */
@Component
public class BackToBackBadge extends OneLevel {

    public BackToBackBadge() {
        super("BACK_TO_BACK", "Deux fois de suite", BadgeFamily.RECOGNITION,
                "Être élu homme du match deux matchs de suite");
    }

    @Override
    boolean earned(PlayerRecord record) {
        return Games.longestRun(record.games(), PlayerRecord.Game::manOfTheMatch) >= 2;
    }
}
