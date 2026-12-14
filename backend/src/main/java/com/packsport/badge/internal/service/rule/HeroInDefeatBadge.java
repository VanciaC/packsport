package com.packsport.badge.internal.service.rule;

import com.packsport.badge.internal.model.BadgeFamily;
import com.packsport.match.MatchResult;
import org.springframework.stereotype.Component;

/**
 * Recognition: man of the match in a lost match.
 */
@Component
public class HeroInDefeatBadge extends OneLevel {

    public HeroInDefeatBadge() {
        super("HERO_IN_DEFEAT", "Héros malheureux", BadgeFamily.RECOGNITION,
                "Être élu homme du match dans une défaite");
    }

    @Override
    boolean earned(PlayerRecord record) {
        return record.games().stream().anyMatch(game -> game.manOfTheMatch() && game.result() == MatchResult.LOSS);
    }
}
