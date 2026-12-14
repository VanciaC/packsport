package com.packsport.badge.internal.service.rule;

import com.packsport.badge.internal.model.BadgeFamily;
import org.springframework.stereotype.Component;

/**
 * Spec §5, collective: captain of a team with 20 matches in its record (#270: verified ones).
 */
@Component
public class CaptainBadge extends OneLevel {

    public CaptainBadge() {
        super("CAPTAIN", "Capitaine courage", BadgeFamily.COLLECTIVE,
                "Être capitaine d’une équipe à " + MATCHES + " matchs vérifiés");
    }

    static final int MATCHES = 20;

    @Override
    boolean earned(PlayerRecord record) {
        return record.teams().stream().anyMatch(team -> team.captain() && team.verifiedMatches() >= MATCHES);
    }
}
