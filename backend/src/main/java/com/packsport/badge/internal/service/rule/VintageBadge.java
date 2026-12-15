package com.packsport.badge.internal.service.rule;

import com.packsport.badge.internal.model.BadgeFamily;
import org.springframework.stereotype.Component;

import java.util.List;

/**
 * Spec §5, recognition: matches rated 8 or more.
 */
@Component
public class VintageBadge extends Levels {

    private static final double RATING = 8;

    public VintageBadge() {
        super("VINTAGE", "Grand cru", BadgeFamily.RECOGNITION, List.of(2, 5, 10, 20, 40, 75),
                count -> "Avoir 8 ou plus de note dans " + plural(count, "match", "matchs"));
    }

    @Override
    public int measure(PlayerRecord record) {
        return Games.countRated(record, RATING);
    }
}
