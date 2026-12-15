package com.packsport.badge.internal.service.rule;

import com.packsport.badge.internal.model.BadgeFamily;
import org.springframework.stereotype.Component;

import java.util.List;

/**
 * Performance: matches won, 5 to 250.
 */
@Component
public class WinsBadge extends Levels {

    public WinsBadge() {
        super("WINS", "Serial winner", BadgeFamily.PERFORMANCE, List.of(5, 10, 25, 50, 100, 250),
                count -> "Gagner " + plural(count, "match", "matchs"));
    }

    @Override
    public int measure(PlayerRecord record) {
        return (int) record.games().stream().filter(Games::won).count();
    }
}
