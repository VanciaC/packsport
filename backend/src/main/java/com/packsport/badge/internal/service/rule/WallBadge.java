package com.packsport.badge.internal.service.rule;

import com.packsport.badge.internal.model.BadgeFamily;
import org.springframework.stereotype.Component;

import java.util.List;

/**
 * Spec §5, performance: matches without conceding.
 */
@Component
public class WallBadge extends Levels {

    public WallBadge() {
        super("GREAT_WALL", "Muraille", BadgeFamily.PERFORMANCE, List.of(2, 5, 10, 20, 40, 75),
                count -> "Ne prendre aucun but dans " + plural(count, "match", "matchs"));
    }

    @Override
    public int measure(PlayerRecord record) {
        return Games.count(record, game -> game.goalsAgainst() == 0);
    }
}
