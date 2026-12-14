package com.packsport.badge.internal.service.rule;

import com.packsport.badge.internal.model.BadgeFamily;
import org.springframework.stereotype.Component;

import java.time.LocalDate;
import java.time.MonthDay;

/**
 * Secret: a match on the anniversary of the first one, a year or more later.
 */
@Component
public class AnniversaryBadge extends OneLevel {

    public AnniversaryBadge() {
        super("ANNIVERSARY", "Joyeux anniversaire", BadgeFamily.SECRET,
                "Jouer le jour anniversaire de ton premier match");
    }

    @Override
    boolean earned(PlayerRecord record) {
        if (record.games().isEmpty()) {
            return false;
        }
        LocalDate first = Games.local(record.games().getFirst()).toLocalDate();
        return record.games().stream().map(game -> Games.local(game).toLocalDate())
                .anyMatch(date -> date.getYear() > first.getYear() && MonthDay.from(date).equals(MonthDay.from(first)));
    }

    @Override
    public boolean secret() {
        return true;
    }
}
