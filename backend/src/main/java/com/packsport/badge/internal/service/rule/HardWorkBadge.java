package com.packsport.badge.internal.service.rule;

import com.packsport.badge.internal.model.BadgeFamily;
import org.springframework.stereotype.Component;

/**
 * Spec §5, progression: "Travail payant", +1 in one category.
 */
@Component
public class HardWorkBadge extends OneLevel {

    public HardWorkBadge() {
        super("HARD_WORK", "Travail payant", BadgeFamily.PROGRESSION,
                "+1 dans une catégorie entre tes premiers et tes derniers matchs notés");
    }

    /** A rise of 1 out of 10 in one radar category: 10 points as the spec first wrote it. */
    static final double GAIN = 1.0;

    @Override
    boolean earned(PlayerRecord record) {
        return Categories.codes(record).stream()
                .anyMatch(code -> Progress.gain(Categories.values(record, code)).orElse(0) >= GAIN - 1e-9);
    }

    @Override
    public String atout() {
        return "HARD_WORK";
    }
}
