package com.packsport.badge.internal.service.rule;

import com.packsport.badge.internal.model.BadgeFamily;
import org.springframework.stereotype.Component;

/**
 * Recognition: the others rate the player's teamwork 8 or more, on average over their last 3 rated matches.
 */
@Component
public class GlueBadge extends OneLevel {

    public GlueBadge() {
        super("GLUE", "Le ciment", BadgeFamily.RECOGNITION,
                "8 ou plus en jeu collectif sur tes 3 derniers matchs notés");
    }

    @Override
    boolean earned(PlayerRecord record) {
        return Games.lastMean(Categories.values(record, "TEAMWORK"), 3).orElse(0) >= 8.0 - 1e-9;
    }
}
