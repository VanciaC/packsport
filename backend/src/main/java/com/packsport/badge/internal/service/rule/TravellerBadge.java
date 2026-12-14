package com.packsport.badge.internal.service.rule;

import com.packsport.badge.internal.model.BadgeFamily;
import org.springframework.stereotype.Component;

/**
 * Regularity: matches in 10 different places.
 */
@Component
public class TravellerBadge extends OneLevel {

    public TravellerBadge() {
        super("TRAVELLER", "Grand voyageur", BadgeFamily.REGULARITY,
                "Jouer dans 10 centres différents");
    }

    @Override
    boolean earned(PlayerRecord record) {
        return Places.distinct(record) >= 10;
    }
}
