package com.packsport.badge.internal.service.rule;

import com.packsport.badge.internal.model.BadgeFamily;
import org.springframework.stereotype.Component;

/** Feat, regularity: two years of weeks in a row with a match. */
@Component
public class TwoYearsFeat extends Feat {

    public TwoYearsFeat() {
        super("TWO_YEARS", "Deux ans sans pause", BadgeFamily.REGULARITY, 104,
                "Jouer 104 semaines d’affilée");
    }

    @Override
    public int measure(PlayerRecord record) {
        return Games.longestWeekRun(record.games());
    }
}
