package com.packsport.badge.internal.service.rule;

import com.packsport.badge.internal.model.BadgeFamily;
import org.springframework.stereotype.Component;

import java.util.List;

/**
 * Progression: a match rated higher than each of at least 5 before it.
 */
@Component
public class PersonalBestBadge extends OneLevel {

    public PersonalBestBadge() {
        super("PERSONAL_BEST", "Record personnel", BadgeFamily.PROGRESSION,
                "Battre ta meilleure note de match, après 5 matchs notés");
    }

    @Override
    boolean earned(PlayerRecord record) {
        List<Double> values = Games.overall(record);
        double best = Double.NEGATIVE_INFINITY;
        for (int i = 0; i < values.size(); i++) {
            if (i >= 5 && values.get(i) > best) {
                return true;
            }
            best = Math.max(best, values.get(i));
        }
        return false;
    }
}
