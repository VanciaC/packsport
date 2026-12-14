package com.packsport.badge.internal.service.rule;

import com.packsport.badge.internal.model.BadgeFamily;
import org.springframework.stereotype.Component;

/**
 * Spec §5, performance: 3 goals in one match.
 */
@Component
public class HatTrickBadge extends OneLevel {

    public HatTrickBadge() {
        super("HAT_TRICK", "Triplé", BadgeFamily.PERFORMANCE,
                "Marquer 3 buts dans un match");
    }

    @Override
    boolean earned(PlayerRecord record) {
        return record.games().stream().anyMatch(game -> game.goals() >= 3);
    }
}
