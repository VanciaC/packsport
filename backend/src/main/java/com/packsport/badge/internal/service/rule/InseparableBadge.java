package com.packsport.badge.internal.service.rule;

import com.packsport.badge.internal.model.BadgeFamily;
import org.springframework.stereotype.Component;

/**
 * Spec §5, collective: "Les inséparables", in the same team for 6 months.
 */
@Component
public class InseparableBadge extends OneLevel {

    public InseparableBadge() {
        super("INSEPARABLE", "Les inséparables", BadgeFamily.COLLECTIVE,
                "Rester 6 mois dans la même équipe");
    }

    @Override
    boolean earned(PlayerRecord record) {
        return Teams.longestMonths(record) >= 6;
    }
}
