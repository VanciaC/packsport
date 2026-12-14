package com.packsport.badge.internal.service.rule;

import com.packsport.badge.internal.model.BadgeFamily;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.OptionalDouble;

/**
 * Spec §5, progression: the overall rating rose by +0.5, +1, +2 (out of 10), the badge the app
 * shows first.
 */
@Component
public class ProgressBadge extends Levels {

    public ProgressBadge() {
        super("PROGRESS", "En progrès", BadgeFamily.PROGRESSION, List.of(5, 10, 20),
                tenths -> Progress.tenths(tenths) + " de note globale entre tes " + Progress.SPAN
                        + " premiers et tes " + Progress.SPAN + " derniers matchs notés");
    }

    @Override
    public int measure(PlayerRecord record) {
        OptionalDouble gain = Progress.gain(Progress.present(record.games().stream().map(PlayerRecord.Game::overall).toList()));
        // In tenths, rounded down: +0.49 is not yet +0.5.
        return gain.isPresent() && gain.getAsDouble() > 0 ? (int) Math.floor(gain.getAsDouble() * 10 + 1e-9) : 0;
    }
}
