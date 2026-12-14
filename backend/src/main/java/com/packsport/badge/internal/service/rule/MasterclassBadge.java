package com.packsport.badge.internal.service.rule;

import com.packsport.badge.internal.model.BadgeFamily;
import org.springframework.stereotype.Component;

/**
 * Recognition: a match rated 9 or more overall.
 */
@Component
public class MasterclassBadge extends OneLevel {

    public MasterclassBadge() {
        super("MASTERCLASS", "Masterclass", BadgeFamily.RECOGNITION,
                "Une note de 9 ou plus sur un match");
    }

    @Override
    boolean earned(PlayerRecord record) {
        return Games.overall(record).stream().anyMatch(value -> value >= 9.0 - 1e-9);
    }
}
