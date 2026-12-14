package com.packsport.badge.internal.service.rule;

import com.packsport.badge.internal.model.BadgeFamily;
import org.springframework.stereotype.Component;

/**
 * Collective: in a team.
 */
@Component
public class RecruitBadge extends OneLevel {

    public RecruitBadge() {
        super("RECRUIT", "Recrue", BadgeFamily.COLLECTIVE,
                "Rejoindre une équipe");
    }

    @Override
    boolean earned(PlayerRecord record) {
        return !record.teams().isEmpty();
    }
}
