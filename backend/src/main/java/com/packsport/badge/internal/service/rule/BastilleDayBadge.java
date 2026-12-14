package com.packsport.badge.internal.service.rule;

import com.packsport.badge.internal.model.BadgeFamily;
import org.springframework.stereotype.Component;

import java.time.MonthDay;

/**
 * Secret: a match on 14 July.
 */
@Component
public class BastilleDayBadge extends OneLevel {

    public BastilleDayBadge() {
        super("BASTILLE_DAY", "Feu d’artifice", BadgeFamily.SECRET,
                "Jouer un match le 14 juillet");
    }

    @Override
    boolean earned(PlayerRecord record) {
        return record.games().stream().anyMatch(game -> MonthDay.from(Games.local(game)).equals(MonthDay.of(7, 14)));
    }

    @Override
    public boolean secret() {
        return true;
    }
}
