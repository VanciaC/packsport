package com.packsport.badge.internal.service.rule;

import com.packsport.badge.internal.model.BadgeFamily;
import org.springframework.stereotype.Component;

/**
 * Spec §5, regularity: the first validated match.
 */
@Component
public class FirstMatchBadge extends OneLevel {

    public FirstMatchBadge() {
        super("FIRST_MATCH", "Premier match", BadgeFamily.REGULARITY,
                "Jouer un match validé");
    }

    @Override
    boolean earned(PlayerRecord record) {
        return !record.games().isEmpty();
    }
}
