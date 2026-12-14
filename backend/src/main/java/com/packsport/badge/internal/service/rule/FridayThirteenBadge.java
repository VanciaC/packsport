package com.packsport.badge.internal.service.rule;

import com.packsport.badge.internal.model.BadgeFamily;
import org.springframework.stereotype.Component;

import java.time.DayOfWeek;

/**
 * Secret: a match on a Friday the 13th.
 */
@Component
public class FridayThirteenBadge extends OneLevel {

    public FridayThirteenBadge() {
        super("FRIDAY_13", "Vendredi 13", BadgeFamily.SECRET,
                "Jouer un match un vendredi 13");
    }

    @Override
    boolean earned(PlayerRecord record) {
        return record.games().stream().map(Games::local)
                .anyMatch(at -> at.getDayOfMonth() == 13 && at.getDayOfWeek() == DayOfWeek.FRIDAY);
    }

    @Override
    public boolean secret() {
        return true;
    }
}
