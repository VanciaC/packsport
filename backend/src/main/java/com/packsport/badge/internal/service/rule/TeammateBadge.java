package com.packsport.badge.internal.service.rule;

import com.packsport.badge.internal.model.BadgeFamily;
import org.springframework.stereotype.Component;

import java.util.List;

/**
 * Spec §5, collective: rated teammates in 10 to 500 matches.
 */
@Component
public class TeammateBadge extends Levels {

    public TeammateBadge() {
        super("TEAMMATE", "Œil de coach", BadgeFamily.COLLECTIVE, List.of(10, 25, 50, 100, 200, 500),
                count -> "Noter tes coéquipiers dans " + plural(count, "match", "matchs"));
    }

    @Override
    public int measure(PlayerRecord record) {
        return record.ratedMatches();
    }
}
