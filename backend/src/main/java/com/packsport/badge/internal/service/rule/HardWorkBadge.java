package com.packsport.badge.internal.service.rule;

import com.packsport.badge.internal.model.BadgeFamily;
import org.springframework.stereotype.Component;

/**
 * Spec §5, progression: "Travail payant", +1 in one radar category.
 */
@Component
public class HardWorkBadge extends OneLevel {

    public HardWorkBadge() {
        super("HARD_WORK", "Travail payant", BadgeFamily.PROGRESSION,
                "+1 dans une catégorie entre tes premiers et tes derniers matchs notés");
    }

    @Override
    boolean earned(PlayerRecord record) {
        return Categories.codes(record).stream()
                .anyMatch(code -> Progress.gain(Categories.values(record, code)).orElse(0) >= 1.0 - 1e-9);
    }

    @Override
    public String atout() {
        return "HARD_WORK";
    }
}
