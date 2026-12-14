package com.packsport.badge.internal.service.rule;

import com.packsport.badge.internal.model.BadgeFamily;
import org.springframework.stereotype.Component;

import java.util.List;

/**
 * Progression: three rated matches in a row, each rated higher than the one before.
 */
@Component
public class OnTheRiseBadge extends OneLevel {

    public OnTheRiseBadge() {
        super("ON_THE_RISE", "Sur la pente", BadgeFamily.PROGRESSION,
                "Une note qui monte 3 matchs notés de suite");
    }

    @Override
    boolean earned(PlayerRecord record) {
        List<Double> values = Games.overall(record);
        for (int i = 2; i < values.size(); i++) {
            if (values.get(i - 2) < values.get(i - 1) && values.get(i - 1) < values.get(i)) {
                return true;
            }
        }
        return false;
    }
}
