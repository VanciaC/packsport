package com.packsport.badge.internal.service.rule;

import com.packsport.badge.internal.model.BadgeFamily;
import org.springframework.stereotype.Component;

import java.time.MonthDay;

/**
 * Secret: a match on 25 December.
 */
@Component
public class ChristmasBadge extends OneLevel {

    public ChristmasBadge() {
        super("CHRISTMAS", "Joyeux Noël", BadgeFamily.SECRET,
                "Jouer un match le jour de Noël");
    }

    @Override
    boolean earned(PlayerRecord record) {
        return record.games().stream().anyMatch(game -> MonthDay.from(Games.local(game)).equals(MonthDay.of(12, 25)));
    }

    @Override
    public boolean secret() {
        return true;
    }
}
