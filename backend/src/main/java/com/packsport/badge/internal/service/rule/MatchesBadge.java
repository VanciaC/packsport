package com.packsport.badge.internal.service.rule;

import com.packsport.badge.internal.model.BadgeFamily;
import org.springframework.stereotype.Component;

import java.util.List;

/**
 * Spec §5, regularity: matches played, 10 to 500 ("10 matchs joués, bravo !").
 */
@Component
public class MatchesBadge extends Levels {

    public MatchesBadge() {
        super("MATCHES", "Bête de terrain", BadgeFamily.REGULARITY, List.of(10, 25, 50, 100, 200, 500),
                count -> "Jouer " + plural(count, "match", "matchs"));
    }

    @Override
    public int measure(PlayerRecord record) {
        return record.games().size();
    }
}
