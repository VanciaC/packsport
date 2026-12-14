package com.packsport.badge.internal.service.rule;

import com.packsport.badge.internal.model.BadgeFamily;
import org.springframework.stereotype.Component;

/**
 * Regularity: a match kicking off before 10:00, Paris time.
 */
@Component
public class EarlyBirdBadge extends OneLevel {

    public EarlyBirdBadge() {
        super("EARLY_BIRD", "Lève-tôt", BadgeFamily.REGULARITY,
                "Jouer un match qui commence avant 10 h");
    }

    @Override
    boolean earned(PlayerRecord record) {
        return record.games().stream().anyMatch(game -> Games.local(game).getHour() < 10);
    }
}
