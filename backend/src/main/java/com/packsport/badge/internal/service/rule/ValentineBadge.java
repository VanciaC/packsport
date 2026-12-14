package com.packsport.badge.internal.service.rule;

import com.packsport.badge.internal.model.BadgeFamily;
import org.springframework.stereotype.Component;

import java.time.MonthDay;

/**
 * Secret: a match on 14 February.
 */
@Component
public class ValentineBadge extends OneLevel {

    public ValentineBadge() {
        super("VALENTINE", "Saint-Valentin", BadgeFamily.SECRET,
                "Jouer un match le 14 février");
    }

    @Override
    boolean earned(PlayerRecord record) {
        return record.games().stream().anyMatch(game -> MonthDay.from(Games.local(game)).equals(MonthDay.of(2, 14)));
    }

    @Override
    public boolean secret() {
        return true;
    }
}
