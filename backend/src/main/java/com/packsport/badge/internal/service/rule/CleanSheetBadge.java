package com.packsport.badge.internal.service.rule;

import com.packsport.badge.internal.model.BadgeFamily;
import org.springframework.stereotype.Component;

/**
 * Spec §5, performance: a match without a goal against.
 */
@Component
public class CleanSheetBadge extends OneLevel {

    public CleanSheetBadge() {
        super("CLEAN_SHEET", "Cage inviolée", BadgeFamily.PERFORMANCE,
                "Ne prendre aucun but dans un match");
    }

    @Override
    boolean earned(PlayerRecord record) {
        return record.games().stream().anyMatch(game -> game.goalsAgainst() == 0);
    }
}
