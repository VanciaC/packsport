package com.packsport.badge.internal.service.rule;

import com.packsport.badge.internal.model.BadgeFamily;
import org.springframework.stereotype.Component;

/**
 * Collective: thirty different teammates.
 */
@Component
public class MixerBadge extends OneLevel {

    public MixerBadge() {
        super("MIXER", "Brassage", BadgeFamily.COLLECTIVE,
                "Jouer avec 30 coéquipiers différents");
    }

    @Override
    boolean earned(PlayerRecord record) {
        return record.games().stream().flatMap(game -> game.teammates().stream()).distinct().count() >= 30;
    }
}
