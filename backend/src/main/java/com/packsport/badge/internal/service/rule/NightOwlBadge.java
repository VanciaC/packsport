package com.packsport.badge.internal.service.rule;

import com.packsport.badge.internal.model.BadgeFamily;
import org.springframework.stereotype.Component;

/**
 * Regularity: a match kicking off at 22:00 or later, Paris time.
 */
@Component
public class NightOwlBadge extends OneLevel {

    public NightOwlBadge() {
        super("NIGHT_OWL", "Oiseau de nuit", BadgeFamily.REGULARITY,
                "Jouer un match qui commence à 22 h ou plus tard");
    }

    @Override
    boolean earned(PlayerRecord record) {
        return record.games().stream().anyMatch(game -> Games.local(game).getHour() >= 22);
    }
}
