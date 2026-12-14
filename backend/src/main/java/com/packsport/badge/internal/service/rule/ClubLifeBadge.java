package com.packsport.badge.internal.service.rule;

import com.packsport.badge.internal.model.BadgeFamily;
import org.springframework.stereotype.Component;

/**
 * Collective: in the same team for two years.
 */
@Component
public class ClubLifeBadge extends OneLevel {

    public ClubLifeBadge() {
        super("CLUB_LIFE", "Une vie de club", BadgeFamily.COLLECTIVE,
                "Rester 2 ans dans la même équipe");
    }

    @Override
    boolean earned(PlayerRecord record) {
        return Teams.longestMonths(record) >= 24;
    }
}
