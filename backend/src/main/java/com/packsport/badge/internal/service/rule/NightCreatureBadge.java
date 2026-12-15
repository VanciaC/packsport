package com.packsport.badge.internal.service.rule;

import com.packsport.badge.internal.model.BadgeFamily;
import org.springframework.stereotype.Component;

import java.util.List;

/**
 * Spec §5, regularity: matches that start at 21:00 or later, in Paris time.
 */
@Component
public class NightCreatureBadge extends Levels {

    private static final int FROM_HOUR = 21;

    public NightCreatureBadge() {
        super("NIGHT_CREATURE", "Créature de la nuit", BadgeFamily.REGULARITY, List.of(5, 10, 25, 50, 100, 200),
                count -> "Jouer " + plural(count, "match", "matchs") + " à partir de 21 h");
    }

    @Override
    public int measure(PlayerRecord record) {
        return Games.count(record, game -> Games.local(game).getHour() >= FROM_HOUR);
    }
}
