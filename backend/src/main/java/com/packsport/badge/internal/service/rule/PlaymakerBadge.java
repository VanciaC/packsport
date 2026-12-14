package com.packsport.badge.internal.service.rule;

import com.packsport.badge.internal.model.BadgeFamily;
import org.springframework.stereotype.Component;

/**
 * Spec §5, performance: "Le distributeur", 5 assists in one match.
 */
@Component
public class PlaymakerBadge extends OneLevel {

    public PlaymakerBadge() {
        super("PLAYMAKER", "Le distributeur", BadgeFamily.PERFORMANCE,
                "Faire 5 passes décisives dans un match");
    }

    @Override
    boolean earned(PlayerRecord record) {
        return record.games().stream().anyMatch(game -> game.assists() >= 5);
    }

    @Override
    public String atout() {
        return "PLAYMAKER";
    }
}
