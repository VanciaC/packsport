package com.packsport.badge.internal.service.rule;

import com.packsport.badge.internal.model.BadgeFamily;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.stereotype.Component;

/**
 * Feat, secrets: eleven secret badges, all there are today. The number is written down, so a secret
 * badge added later takes the feat from nobody. It reads the other badges as {@link LivingLegendFeat}.
 */
@Component
public class InTheSecretFeat extends Feat {

    static final int SECRETS = 11;

    private final ObjectProvider<BadgeRule> rules;

    public InTheSecretFeat(ObjectProvider<BadgeRule> rules) {
        super("IN_THE_SECRET", "Dans le secret", BadgeFamily.SECRET, SECRETS,
                "Débloquer " + SECRETS + " badges secrets");
        this.rules = rules;
    }

    @Override
    public int measure(PlayerRecord record) {
        return (int) rules.stream().filter(rule -> rule.secret() && rule.level(record) > 0).count();
    }
}
