package com.packsport.badge.internal.service.rule;

import com.packsport.badge.internal.model.BadgeFamily;
import org.springframework.stereotype.Component;

import java.time.MonthDay;

/**
 * Secret: a match on 1 April.
 */
@Component
public class AprilFoolBadge extends OneLevel {

    public AprilFoolBadge() {
        super("APRIL_FOOL", "Poisson d’avril", BadgeFamily.SECRET,
                "Jouer un match le 1er avril");
    }

    @Override
    boolean earned(PlayerRecord record) {
        return record.games().stream().anyMatch(game -> MonthDay.from(Games.local(game)).equals(MonthDay.of(4, 1)));
    }

    @Override
    public boolean secret() {
        return true;
    }
}
