package com.packsport.badge.internal.service.rule;

import com.packsport.badge.internal.model.BadgeFamily;
import org.springframework.stereotype.Component;

/**
 * Collective: wears a team's armband.
 */
@Component
public class ArmbandBadge extends OneLevel {

    public ArmbandBadge() {
        super("ARMBAND", "Le brassard", BadgeFamily.COLLECTIVE,
                "Être capitaine d’une équipe");
    }

    @Override
    boolean earned(PlayerRecord record) {
        return record.teams().stream().anyMatch(PlayerRecord.Team::captain);
    }
}
