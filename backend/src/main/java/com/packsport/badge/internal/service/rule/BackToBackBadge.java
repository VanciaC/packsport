package com.packsport.badge.internal.service.rule;

import com.packsport.badge.internal.model.BadgeFamily;
import org.springframework.stereotype.Component;

import java.util.List;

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
        List<PlayerRecord.Game> games = record.games();
        for (int i = 1; i < games.size(); i++) {
            if (games.get(i - 1).manOfTheMatch() && games.get(i).manOfTheMatch()) {
                return true;
            }
        }
        return false;
    }
}
