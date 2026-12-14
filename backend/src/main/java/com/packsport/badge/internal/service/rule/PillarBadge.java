package com.packsport.badge.internal.service.rule;

import com.packsport.badge.internal.model.BadgeFamily;
import org.springframework.stereotype.Component;

/**
 * Collective: in a team with 10 matches in its record.
 */
@Component
public class PillarBadge extends OneLevel {

    public PillarBadge() {
        super("PILLAR", "Pilier", BadgeFamily.COLLECTIVE,
                "Être dans une équipe à 10 matchs vérifiés");
    }

    @Override
    boolean earned(PlayerRecord record) {
        return record.teams().stream().anyMatch(team -> team.verifiedMatches() >= 10);
    }
}
