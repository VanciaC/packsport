package com.packsport.badge.internal.service.rule;

import com.packsport.badge.internal.model.BadgeFamily;
import org.springframework.stereotype.Component;

import java.util.List;

/**
 * Spec §5, performance: matches with two goals or more.
 */
@Component
public class TriggerBadge extends Levels {

    private static final int GOALS = 2;

    public TriggerBadge() {
        super("TRIGGER", "Fine gâchette", BadgeFamily.PERFORMANCE, List.of(3, 5, 10, 25, 50, 100),
                count -> "Marquer 2 buts ou plus dans " + plural(count, "match", "matchs"));
    }

    @Override
    public int measure(PlayerRecord record) {
        return Games.count(record, game -> game.goals() >= GOALS);
    }
}
