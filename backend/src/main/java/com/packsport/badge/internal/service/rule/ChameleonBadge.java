package com.packsport.badge.internal.service.rule;

import com.packsport.badge.internal.model.BadgeFamily;
import org.springframework.stereotype.Component;

import java.util.List;

/**
 * Spec §5, collective: different teammates played with, 10 to 150.
 */
@Component
public class ChameleonBadge extends Levels {

    public ChameleonBadge() {
        super("CHAMELEON", "Caméléon", BadgeFamily.COLLECTIVE, List.of(10, 20, 40, 60, 100, 150),
                count -> "Jouer avec " + count + " coéquipiers différents");
    }

    @Override
    public int measure(PlayerRecord record) {
        return Games.teammates(record).size();
    }
}
