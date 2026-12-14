package com.packsport.badge.internal.service.rule;

import com.packsport.badge.internal.model.BadgeFamily;
import org.springframework.stereotype.Component;

/**
 * Spec §5, secret: a match ending 10-10.
 */
@Component
public class TenTenBadge extends OneLevel {

    public TenTenBadge() {
        super("TEN_TEN", "10-10", BadgeFamily.SECRET,
                "Finir un match à 10-10");
    }

    @Override
    boolean earned(PlayerRecord record) {
        return record.games().stream().anyMatch(game -> game.goalsFor() == 10 && game.goalsAgainst() == 10);
    }

    @Override
    public boolean secret() {
        return true;
    }
}
