package com.packsport.badge.internal.service.rule;

import com.packsport.badge.internal.model.BadgeFamily;
import org.springframework.stereotype.Component;

import java.util.List;

/**
 * Spec §5, performance: the longest run of wins, 3 to 20; a draw breaks it.
 */
@Component
public class WinStreakBadge extends Levels {

    public WinStreakBadge() {
        super("WIN_STREAK", "Série de victoires", BadgeFamily.PERFORMANCE, List.of(3, 5, 7, 10, 15, 20),
                count -> "Gagner " + count + " matchs d’affilée");
    }

    @Override
    public int measure(PlayerRecord record) {
        return Games.longestRun(record.games(), Games::won);
    }
}
