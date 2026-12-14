package com.packsport.badge.internal.service.rule;

import com.packsport.badge.internal.model.BadgeFamily;
import org.springframework.stereotype.Component;

/**
 * Collective: rated teammates after each of ten validated matches in a row.
 */
@Component
public class DiligentBadge extends OneLevel {

    public DiligentBadge() {
        super("DILIGENT", "Assidu", BadgeFamily.COLLECTIVE,
                "Noter tes coéquipiers 10 matchs de suite");
    }

    @Override
    boolean earned(PlayerRecord record) {
        return Games.longestRun(record.games(), PlayerRecord.Game::ratedTeammates) >= 10;
    }
}
