package com.packsport.badge.internal.service.rule;

import com.packsport.badge.internal.model.BadgeFamily;
import com.packsport.badge.internal.model.BadgeUnit;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.OptionalDouble;

/**
 * Progression: the level reached, the mean overall rating of the last 3 rated matches, 6.0 to 8.5.
 */
@Component
public class PeakBadge extends Levels {

    public PeakBadge() {
        super("PEAK", "Phénomène", BadgeFamily.PROGRESSION, List.of(60, 65, 70, 75, 80, 85),
                tenths -> "Une moyenne de " + (tenths / 10) + "," + (tenths % 10) + " sur tes 3 derniers matchs notés");
    }

    @Override
    public int measure(PlayerRecord record) {
        OptionalDouble mean = Games.lastMean(Games.overall(record), 3);
        return mean.isPresent() ? Games.tenths(mean.getAsDouble()) : 0;
    }

    @Override
    public BadgeUnit unit() {
        return BadgeUnit.RATING;
    }
}
