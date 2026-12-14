package com.packsport.badge.internal.service.rule;

import com.packsport.badge.internal.model.BadgeFamily;
import org.springframework.stereotype.Component;

import java.util.stream.Collectors;

/**
 * Collective: ten matches on the same side as one teammate.
 */
@Component
public class DuoBadge extends OneLevel {

    public DuoBadge() {
        super("DUO", "Duo de choc", BadgeFamily.COLLECTIVE,
                "Jouer 10 matchs avec le même coéquipier");
    }

    @Override
    boolean earned(PlayerRecord record) {
        return record.games().stream().flatMap(game -> game.teammates().stream())
                .collect(Collectors.groupingBy(id -> id, Collectors.counting())).values().stream()
                .anyMatch(count -> count >= 10);
    }
}
