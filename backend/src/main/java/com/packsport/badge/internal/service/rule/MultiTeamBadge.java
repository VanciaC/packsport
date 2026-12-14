package com.packsport.badge.internal.service.rule;

import com.packsport.badge.internal.model.BadgeFamily;
import org.springframework.stereotype.Component;

/**
 * Collective: in three teams.
 */
@Component
public class MultiTeamBadge extends OneLevel {

    public MultiTeamBadge() {
        super("MULTI_TEAM", "Multi-casquettes", BadgeFamily.COLLECTIVE,
                "Être dans 3 équipes");
    }

    @Override
    boolean earned(PlayerRecord record) {
        return record.teams().size() >= 3;
    }
}
