package com.packsport.badge.internal.service.rule;

import com.packsport.badge.internal.model.BadgeFamily;
import org.springframework.stereotype.Component;

/** Feat, regularity: a thousand matches. */
@Component
public class ImmortalFeat extends Feat {

    public ImmortalFeat() {
        super("IMMORTAL", "Immortel", BadgeFamily.REGULARITY, 1000,
                "Jouer 1 000 matchs");
    }

    @Override
    public int measure(PlayerRecord record) {
        return record.games().size();
    }
}
