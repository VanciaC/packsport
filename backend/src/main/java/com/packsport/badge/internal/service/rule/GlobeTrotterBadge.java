package com.packsport.badge.internal.service.rule;

import com.packsport.badge.internal.model.BadgeFamily;
import org.springframework.stereotype.Component;

/**
 * Spec §5, regularity: "Globe-trotter", matches in 3 different places.
 */
@Component
public class GlobeTrotterBadge extends OneLevel {

    public GlobeTrotterBadge() {
        super("GLOBE_TROTTER", "Globe-trotter", BadgeFamily.REGULARITY,
                "Jouer dans 3 centres différents");
    }

    @Override
    boolean earned(PlayerRecord record) {
        return Places.distinct(record) >= 3;
    }

    @Override
    public String atout() {
        return "GLOBE_TROTTER";
    }
}
