package com.packsport.badge.internal.service.rule;

import com.packsport.badge.internal.model.BadgeFamily;
import org.springframework.stereotype.Component;

import java.time.MonthDay;

/**
 * Spec §5, secret: a match on 1 January.
 */
@Component
public class NewYearBadge extends OneLevel {

    public NewYearBadge() {
        super("NEW_YEAR", "Bonne année !", BadgeFamily.SECRET, "Jouer un match un 1er janvier");
    }

    @Override
    boolean earned(PlayerRecord record) {
        return record.games().stream().anyMatch(game -> {
            MonthDay day = MonthDay.from(game.playedAt().atZone(PlayerRecord.ZONE));
            return day.equals(MonthDay.of(1, 1));
        });
    }

    @Override
    public boolean secret() {
        return true;
    }
}
