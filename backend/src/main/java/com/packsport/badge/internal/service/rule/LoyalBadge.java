package com.packsport.badge.internal.service.rule;

import com.packsport.badge.internal.model.BadgeFamily;
import org.springframework.stereotype.Component;

/**
 * Spec §5, regularity: "Fidèle au poste", a match in each of 4 weeks in a row (Monday to Sunday, Paris time).
 */
@Component
public class LoyalBadge extends OneLevel {

    public LoyalBadge() {
        super("LOYAL", "Fidèle au poste", BadgeFamily.REGULARITY,
                "Jouer 4 semaines d’affilée");
    }

    @Override
    boolean earned(PlayerRecord record) {
        return Games.longestWeekRun(record.games()) >= 4;
    }

    @Override
    public String atout() {
        return "LOYAL";
    }
}
