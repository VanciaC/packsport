package com.packsport.badge.internal.service.rule;

import com.packsport.badge.internal.model.BadgeFamily;
import org.springframework.stereotype.Component;

/**
 * Secret: every goal of the side, three or more.
 */
@Component
public class OneManShowBadge extends OneLevel {

    public OneManShowBadge() {
        super("ONE_MAN_SHOW", "One man show", BadgeFamily.SECRET,
                "Marquer tous les buts de ton équipe, 3 ou plus");
    }

    @Override
    boolean earned(PlayerRecord record) {
        return record.games().stream().anyMatch(game -> game.goals() >= 3 && game.goals() == game.goalsFor());
    }

    @Override
    public boolean secret() {
        return true;
    }
}
