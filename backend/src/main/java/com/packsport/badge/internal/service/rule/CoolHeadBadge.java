package com.packsport.badge.internal.service.rule;

import com.packsport.badge.internal.model.BadgeFamily;
import org.springframework.stereotype.Component;

import java.util.List;

/**
 * Spec §5, progression: self-assessments made, 5 to 150.
 */
@Component
public class CoolHeadBadge extends Levels {

    public CoolHeadBadge() {
        super("COOL_HEAD", "Tête froide", BadgeFamily.PROGRESSION, List.of(5, 10, 20, 40, 75, 150),
                count -> "Faire " + plural(count, "auto-évaluation", "auto-évaluations"));
    }

    @Override
    public int measure(PlayerRecord record) {
        return record.selfGaps().size();
    }
}
