package com.packsport.badge.internal.service.rule;

import com.packsport.badge.internal.model.BadgeFamily;
import org.springframework.stereotype.Component;

/**
 * Performance: 5 goals in one match.
 */
@Component
public class FestivalBadge extends OneLevel {

    public FestivalBadge() {
        super("FESTIVAL", "Festival", BadgeFamily.PERFORMANCE,
                "Marquer 5 buts dans un match");
    }

    @Override
    boolean earned(PlayerRecord record) {
        return record.games().stream().anyMatch(game -> game.goals() >= 5);
    }
}
