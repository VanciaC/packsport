package com.packsport.badge.internal.service.rule;

import com.packsport.badge.internal.model.BadgeFamily;
import org.springframework.stereotype.Component;

import java.util.List;

/**
 * Progression: every radar category rose, at least three of them measured.
 */
@Component
public class AllRoundBadge extends OneLevel {

    public AllRoundBadge() {
        super("ALL_ROUND", "Tout progresse", BadgeFamily.PROGRESSION,
                "Progresser dans toutes les catégories entre tes premiers et tes derniers matchs notés");
    }

    @Override
    boolean earned(PlayerRecord record) {
        List<String> measured = Categories.codes(record).stream()
                .filter(code -> Progress.gain(Categories.values(record, code)).isPresent())
                .toList();
        return measured.size() >= 3 && measured.stream()
                .allMatch(code -> Progress.gain(Categories.values(record, code)).getAsDouble() > 0);
    }
}
