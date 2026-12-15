package com.packsport.badge.internal.service.rule;

import com.packsport.badge.internal.model.BadgeFamily;
import com.packsport.badge.internal.model.BadgeUnit;
import org.springframework.stereotype.Component;

import java.util.List;

/**
 * Feat, progression: 9 or more on average over ten rated matches in a row. The best run ever
 * counts, not the last one, so a bad evening takes nothing back.
 */
@Component
public class UntouchableFeat extends Feat {

    private static final int RUN = 10;

    public UntouchableFeat() {
        super("UNTOUCHABLE", "Intouchable", BadgeFamily.PROGRESSION, 90,
                "Avoir 9 ou plus de moyenne sur 10 matchs notés de suite");
    }

    /** The best mean of ten rated matches in a row, in tenths; 0 with fewer than ten. */
    @Override
    public int measure(PlayerRecord record) {
        List<Double> ratings = Games.overall(record);
        double best = 0;
        for (int end = RUN; end <= ratings.size(); end++) {
            best = Math.max(best, Games.lastMean(ratings.subList(0, end), RUN).orElseThrow());
        }
        return Games.tenths(best);
    }

    @Override
    public BadgeUnit unit() {
        return BadgeUnit.RATING;
    }
}
