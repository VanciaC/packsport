package com.packsport.badge.internal.service.rule;

import com.packsport.badge.internal.model.BadgeFamily;
import org.springframework.stereotype.Component;

/**
 * Progression: three self-assessments (US-30), each compared to the card.
 */
@Component
public class SelfAwareBadge extends OneLevel {

    public SelfAwareBadge() {
        super("SELF_AWARE", "Introspection", BadgeFamily.PROGRESSION,
                "Faire 3 auto-évaluations");
    }

    @Override
    boolean earned(PlayerRecord record) {
        return record.selfGaps().size() >= 3;
    }
}
