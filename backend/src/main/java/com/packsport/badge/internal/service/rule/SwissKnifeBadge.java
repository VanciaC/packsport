package com.packsport.badge.internal.service.rule;

import com.packsport.badge.internal.model.BadgeFamily;
import org.springframework.stereotype.Component;

import java.util.List;

/**
 * Spec §5, performance: matches with both a goal and an assist.
 */
@Component
public class SwissKnifeBadge extends Levels {

    public SwissKnifeBadge() {
        super("SWISS_KNIFE", "Couteau suisse", BadgeFamily.PERFORMANCE, List.of(3, 5, 10, 25, 50, 100),
                count -> "Marquer et faire une passe décisive dans " + plural(count, "match", "matchs"));
    }

    @Override
    public int measure(PlayerRecord record) {
        return Games.count(record, game -> game.goals() > 0 && game.assists() > 0);
    }
}
