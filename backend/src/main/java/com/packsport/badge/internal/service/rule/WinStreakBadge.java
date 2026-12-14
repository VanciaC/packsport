package com.packsport.badge.internal.service.rule;

import com.packsport.badge.internal.model.BadgeFamily;
import com.packsport.match.MatchResult;
import org.springframework.stereotype.Component;

import java.util.List;

/**
 * Spec §5, performance: the longest run of wins in a row, 3, 5, 10; a draw breaks it.
 */
@Component
public class WinStreakBadge extends Levels {

    public WinStreakBadge() {
        super("WIN_STREAK", "Série de victoires", BadgeFamily.PERFORMANCE, List.of(3, 5, 10),
                count -> "Gagner " + count + " matchs d’affilée");
    }

    @Override
    public int measure(PlayerRecord record) {
        int best = 0;
        int run = 0;
        for (PlayerRecord.Game game : record.games()) {
            run = game.result() == MatchResult.WIN ? run + 1 : 0;
            best = Math.max(best, run);
        }
        return best;
    }
}
