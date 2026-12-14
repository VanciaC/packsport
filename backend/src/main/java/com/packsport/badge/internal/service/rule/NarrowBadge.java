package com.packsport.badge.internal.service.rule;

import com.packsport.badge.internal.model.BadgeFamily;
import org.springframework.stereotype.Component;

/**
 * Performance: a win by a single goal.
 */
@Component
public class NarrowBadge extends OneLevel {

    public NarrowBadge() {
        super("NARROW", "Sur le fil", BadgeFamily.PERFORMANCE,
                "Gagner avec un seul but d’écart");
    }

    @Override
    boolean earned(PlayerRecord record) {
        return record.games().stream().anyMatch(game -> Games.won(game) && game.goalsFor() - game.goalsAgainst() == 1);
    }
}
