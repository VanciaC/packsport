package com.packsport.badge.internal.service.rule;

import com.packsport.badge.internal.model.BadgeFamily;
import org.springframework.stereotype.Component;

import java.util.List;

/**
 * Spec §5, collective: the most matches played with one teammate, 15 to 200.
 */
@Component
public class RightHandBadge extends Levels {

    public RightHandBadge() {
        super("RIGHT_HAND", "Bras droit", BadgeFamily.COLLECTIVE, List.of(15, 25, 50, 75, 100, 200),
                count -> "Jouer " + plural(count, "match", "matchs") + " avec le même coéquipier");
    }

    @Override
    public int measure(PlayerRecord record) {
        return Games.teammates(record).values().stream().mapToInt(Long::intValue).max().orElse(0);
    }
}
