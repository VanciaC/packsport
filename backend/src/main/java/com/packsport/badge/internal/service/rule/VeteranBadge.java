package com.packsport.badge.internal.service.rule;

import com.packsport.badge.internal.model.BadgeFamily;
import org.springframework.stereotype.Component;

import java.time.Instant;
import java.time.temporal.ChronoUnit;

/**
 * Regularity: a match at least a year after the first one.
 */
@Component
public class VeteranBadge extends OneLevel {

    public VeteranBadge() {
        super("VETERAN", "Vieux briscard", BadgeFamily.REGULARITY,
                "Toujours là un an après ton premier match");
    }

    @Override
    boolean earned(PlayerRecord record) {
        if (record.games().isEmpty()) {
            return false;
        }
        Instant first = record.games().getFirst().playedAt();
        Instant last = record.games().getLast().playedAt();
        return !first.plus(365, ChronoUnit.DAYS).isAfter(last);
    }
}
