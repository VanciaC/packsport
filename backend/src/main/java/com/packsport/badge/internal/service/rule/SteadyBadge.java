package com.packsport.badge.internal.service.rule;

import com.packsport.badge.internal.model.BadgeFamily;
import org.springframework.stereotype.Component;

import java.util.List;

/**
 * Progression: five rated matches in a row within half a point of each other.
 */
@Component
public class SteadyBadge extends OneLevel {

    public SteadyBadge() {
        super("STEADY", "Constance", BadgeFamily.PROGRESSION,
                "5 matchs notés de suite à moins de 0,5 d’écart");
    }

    @Override
    boolean earned(PlayerRecord record) {
        List<Double> values = Games.overall(record);
        for (int i = 4; i < values.size(); i++) {
            List<Double> five = values.subList(i - 4, i + 1);
            double spread = five.stream().mapToDouble(Double::doubleValue).max().orElseThrow()
                    - five.stream().mapToDouble(Double::doubleValue).min().orElseThrow();
            if (spread <= 0.5 + 1e-9) {
                return true;
            }
        }
        return false;
    }
}
