package com.packsport.badge.internal.service.rule;

import com.packsport.badge.internal.model.BadgeFamily;
import org.springframework.stereotype.Component;

import java.util.List;

/**
 * Spec §5, recognition: matches rated 7 or more.
 */
@Component
public class SafeBetBadge extends Levels {

    private static final double RATING = 7;

    public SafeBetBadge() {
        super("SAFE_BET", "Valeur sûre", BadgeFamily.RECOGNITION, List.of(3, 5, 10, 25, 50, 100),
                count -> "Avoir 7 ou plus de note dans " + plural(count, "match", "matchs"));
    }

    @Override
    public int measure(PlayerRecord record) {
        return Games.countRated(record, RATING);
    }
}
