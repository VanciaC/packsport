package com.packsport.badge.internal.service.rule;

import com.packsport.badge.internal.model.BadgeFamily;
import org.springframework.stereotype.Component;

import java.util.List;

/**
 * Spec §5, progression: "Lucide", the gap between the player's view and the others' shrank:
 * the latest self-assessment is closer to today's card than the first, by 0.5 on average.
 */
@Component
public class LucidBadge extends OneLevel {

    public LucidBadge() {
        super("LUCID", "Lucide", BadgeFamily.PROGRESSION,
                "Une auto-évaluation plus proche de l’avis des autres que ta première");
    }

    /** How much closer, out of 10 on average per category. */
    static final double CLOSER_BY = 0.5;

    @Override
    boolean earned(PlayerRecord record) {
        List<Double> gaps = record.selfGaps();
        return gaps.size() >= 2 && gaps.getFirst() - gaps.getLast() >= CLOSER_BY - 1e-9;
    }

    @Override
    public String atout() {
        return "LUCID";
    }
}
