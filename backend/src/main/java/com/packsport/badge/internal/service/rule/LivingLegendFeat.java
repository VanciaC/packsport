package com.packsport.badge.internal.service.rule;

import com.packsport.badge.internal.model.BadgeFamily;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.stereotype.Component;

/**
 * Feat, recognition: a legend in each family that has levels. It reads the other badges, so it
 * gets them through a provider: asking for the list would be a circle, this rule being in it.
 */
@Component
public class LivingLegendFeat extends Feat {

    /** Every family but the secrets, which have no levels. */
    private static final int FAMILIES = 5;

    private final ObjectProvider<BadgeRule> rules;

    public LivingLegendFeat(ObjectProvider<BadgeRule> rules) {
        super("LIVING_LEGEND", "Légende vivante", BadgeFamily.RECOGNITION, FAMILIES,
                "Avoir un badge Légende dans chacune des 5 familles à niveaux");
        this.rules = rules;
    }

    /** How many families the player has a legend in. */
    @Override
    public int measure(PlayerRecord record) {
        return (int) rules.stream()
                .filter(rule -> rule.thresholds().size() == Levels.LEVELS && rule.level(record) == Levels.LEVELS)
                .map(BadgeRule::family)
                .distinct()
                .count();
    }
}
