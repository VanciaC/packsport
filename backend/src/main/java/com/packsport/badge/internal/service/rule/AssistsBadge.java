package com.packsport.badge.internal.service.rule;

import com.packsport.badge.internal.model.BadgeFamily;
import org.springframework.stereotype.Component;

import java.util.List;

/**
 * Performance: assists, 10 to 500.
 */
@Component
public class AssistsBadge extends Levels {

    public AssistsBadge() {
        super("ASSISTS", "Passeur", BadgeFamily.PERFORMANCE, List.of(10, 25, 50, 100, 200, 500),
                count -> "Faire " + plural(count, "passe décisive", "passes décisives"));
    }

    @Override
    public int measure(PlayerRecord record) {
        return record.games().stream().mapToInt(PlayerRecord.Game::assists).sum();
    }
}
