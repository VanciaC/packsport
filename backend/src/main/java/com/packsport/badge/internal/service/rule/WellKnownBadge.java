package com.packsport.badge.internal.service.rule;

import com.packsport.badge.internal.model.BadgeFamily;
import org.springframework.stereotype.Component;

/**
 * Spec §5, recognition: "Connu dans le quartier", rated by 20 players.
 */
@Component
public class WellKnownBadge extends OneLevel {

    public WellKnownBadge() {
        super("WELL_KNOWN", "Connu dans le quartier", BadgeFamily.RECOGNITION,
                "Être noté par " + RATERS + " joueurs différents");
    }

    static final int RATERS = 20;

    @Override
    boolean earned(PlayerRecord record) {
        return record.distinctRaters() >= RATERS;
    }

    @Override
    public String atout() {
        return "WELL_KNOWN";
    }
}
