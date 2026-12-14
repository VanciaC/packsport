package com.packsport.badge.internal.service.rule;

import com.packsport.badge.internal.model.BadgeFamily;
import org.springframework.stereotype.Component;

/**
 * Secret: a goalless draw.
 */
@Component
public class NilNilBadge extends OneLevel {

    public NilNilBadge() {
        super("NIL_NIL", "Le 0-0", BadgeFamily.SECRET,
                "Finir un match à 0-0");
    }

    @Override
    boolean earned(PlayerRecord record) {
        return record.games().stream().anyMatch(game -> game.goalsFor() == 0 && game.goalsAgainst() == 0);
    }

    @Override
    public boolean secret() {
        return true;
    }
}
