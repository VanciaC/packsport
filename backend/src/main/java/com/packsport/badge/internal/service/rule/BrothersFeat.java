package com.packsport.badge.internal.service.rule;

import com.packsport.badge.internal.model.BadgeFamily;
import org.springframework.stereotype.Component;

/** Feat, collective: five hundred matches on the same side as one teammate. */
@Component
public class BrothersFeat extends Feat {

    public BrothersFeat() {
        super("BROTHERS", "Frères de terrain", BadgeFamily.COLLECTIVE, 500,
                "Jouer 500 matchs avec le même coéquipier");
    }

    @Override
    public int measure(PlayerRecord record) {
        return Games.teammates(record).values().stream().mapToInt(Long::intValue).max().orElse(0);
    }
}
