package com.packsport.badge.internal.service.rule;

import com.packsport.badge.internal.model.BadgeFamily;
import org.springframework.stereotype.Component;

import java.util.List;

/**
 * Progression: a rated match a full point above the previous one.
 */
@Component
public class BounceBackBadge extends OneLevel {

    public BounceBackBadge() {
        super("BOUNCE_BACK", "Retour en force", BadgeFamily.PROGRESSION,
                "Prendre +1 de note d’un match noté au suivant");
    }

    @Override
    boolean earned(PlayerRecord record) {
        List<Double> values = Games.overall(record);
        for (int i = 1; i < values.size(); i++) {
            if (values.get(i) - values.get(i - 1) >= 1.0 - 1e-9) {
                return true;
            }
        }
        return false;
    }
}
