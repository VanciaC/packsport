package com.packsport.badge.internal.service.rule;

import com.packsport.badge.internal.model.BadgeFamily;
import org.springframework.stereotype.Component;

import java.util.Locale;

/**
 * Spec §5, regularity: "Globe-trotter", matches in 3 different places. A center of the list
 * gives the same label every time; free text counts as written, case aside.
 */
@Component
public class GlobeTrotterBadge extends OneLevel {

    public GlobeTrotterBadge() {
        super("GLOBE_TROTTER", "Globe-trotter", BadgeFamily.REGULARITY,
                "Jouer dans " + PLACES + " centres différents");
    }

    static final int PLACES = 3;

    @Override
    boolean earned(PlayerRecord record) {
        return record.games().stream()
                .map(PlayerRecord.Game::location)
                .filter(location -> location != null && !location.isBlank())
                .map(location -> location.strip().toLowerCase(Locale.ROOT))
                .distinct()
                .count() >= PLACES;
    }

    @Override
    public String atout() {
        return "GLOBE_TROTTER";
    }
}
