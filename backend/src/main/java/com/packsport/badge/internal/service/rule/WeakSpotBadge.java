package com.packsport.badge.internal.service.rule;

import com.packsport.badge.internal.model.BadgeFamily;
import org.springframework.stereotype.Component;

import java.util.Comparator;

/**
 * Spec §5, progression: the point to work on improved, read as the weakest category of the
 * first matches rising by +0.5.
 */
@Component
public class WeakSpotBadge extends OneLevel {

    public WeakSpotBadge() {
        super("WEAK_SPOT", "Point faible renforcé", BadgeFamily.PROGRESSION,
                "+0,5 dans ta catégorie la plus faible de tes premiers matchs notés");
    }

    static final double GAIN = 0.5;

    @Override
    boolean earned(PlayerRecord record) {
        return Categories.codes(record).stream()
                .filter(code -> Progress.start(Categories.values(record, code)).isPresent())
                .min(Comparator.comparingDouble(code -> Progress.start(Categories.values(record, code)).getAsDouble()))
                .map(weakest -> Progress.gain(Categories.values(record, weakest)).orElse(0) >= GAIN - 1e-9)
                .orElse(false);
    }
}
