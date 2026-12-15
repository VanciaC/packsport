package com.packsport.badge.internal.service.rule;

import com.packsport.badge.internal.model.BadgeFamily;
import org.springframework.stereotype.Component;

import java.util.List;

/**
 * Spec §5, performance: matches won by three goals or more.
 */
@Component
public class TerrorBadge extends Levels {

    private static final int MARGIN = 3;

    public TerrorBadge() {
        super("TERROR", "Terreur des terrains", BadgeFamily.PERFORMANCE, List.of(3, 5, 10, 25, 50, 100),
                count -> "Gagner " + plural(count, "match", "matchs") + " avec 3 buts d’écart ou plus");
    }

    @Override
    public int measure(PlayerRecord record) {
        return Games.count(record, game -> Games.won(game) && game.goalsFor() - game.goalsAgainst() >= MARGIN);
    }
}
