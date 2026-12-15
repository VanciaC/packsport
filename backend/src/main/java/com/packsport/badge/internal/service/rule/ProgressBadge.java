package com.packsport.badge.internal.service.rule;

import com.packsport.badge.internal.model.BadgeFamily;
import com.packsport.badge.internal.model.BadgeUnit;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.OptionalDouble;

/**
 * Spec §5, progression: the overall rating rose, from +0.5 to +4 (out of 10), the badge the app shows first.
 */
@Component
public class ProgressBadge extends Levels {

    public ProgressBadge() {
        super("PROGRESS", "Étoile montante", BadgeFamily.PROGRESSION, List.of(5, 10, 15, 20, 30, 40),
                tenths -> Progress.tenths(tenths) + " de note globale entre tes " + Progress.SPAN
                        + " premiers et tes " + Progress.SPAN + " derniers matchs notés");
    }

    @Override
    public int measure(PlayerRecord record) {
        OptionalDouble gain = Progress.gain(Games.overall(record));
        return gain.isPresent() && gain.getAsDouble() > 0 ? Games.tenths(gain.getAsDouble()) : 0;
    }

    @Override
    public BadgeUnit unit() {
        return BadgeUnit.GAIN;
    }
}
