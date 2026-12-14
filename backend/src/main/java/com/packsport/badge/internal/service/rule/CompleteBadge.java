package com.packsport.badge.internal.service.rule;

import com.packsport.badge.internal.model.BadgeFamily;
import org.springframework.stereotype.Component;

/**
 * Performance: a goal and an assist in the same match.
 */
@Component
public class CompleteBadge extends OneLevel {

    public CompleteBadge() {
        super("COMPLETE", "Complet", BadgeFamily.PERFORMANCE,
                "Marquer et faire une passe décisive dans le même match");
    }

    @Override
    boolean earned(PlayerRecord record) {
        return record.games().stream().anyMatch(game -> game.goals() > 0 && game.assists() > 0);
    }
}
