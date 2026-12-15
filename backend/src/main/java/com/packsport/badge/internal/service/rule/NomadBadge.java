package com.packsport.badge.internal.service.rule;

import com.packsport.badge.internal.model.BadgeFamily;
import org.springframework.stereotype.Component;

import java.util.List;

/**
 * Spec §5, regularity: different places played in, 5 to 50.
 */
@Component
public class NomadBadge extends Levels {

    public NomadBadge() {
        super("NOMAD", "Âme nomade", BadgeFamily.REGULARITY, List.of(5, 8, 12, 20, 30, 50),
                count -> "Jouer dans " + count + " centres différents");
    }

    @Override
    public int measure(PlayerRecord record) {
        return Places.distinct(record);
    }
}
