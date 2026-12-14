package com.packsport.badge.internal.service.rule;

import com.packsport.badge.internal.model.BadgeFamily;
import org.springframework.stereotype.Component;

/**
 * Performance: a win by five goals or more.
 */
@Component
public class SteamrollerBadge extends OneLevel {

    public SteamrollerBadge() {
        super("STEAMROLLER", "Rouleau compresseur", BadgeFamily.PERFORMANCE,
                "Gagner avec 5 buts d’écart");
    }

    @Override
    boolean earned(PlayerRecord record) {
        return record.games().stream().anyMatch(game -> game.goalsFor() - game.goalsAgainst() >= 5);
    }
}
