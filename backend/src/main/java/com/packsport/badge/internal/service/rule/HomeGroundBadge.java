package com.packsport.badge.internal.service.rule;

import com.packsport.badge.internal.model.BadgeFamily;
import org.springframework.stereotype.Component;

/**
 * Regularity: 10 matches at the same place.
 */
@Component
public class HomeGroundBadge extends OneLevel {

    public HomeGroundBadge() {
        super("HOME_GROUND", "Chez soi", BadgeFamily.REGULARITY,
                "Jouer 10 matchs dans le même centre");
    }

    @Override
    boolean earned(PlayerRecord record) {
        return Places.mostAtOne(record) >= 10;
    }
}
