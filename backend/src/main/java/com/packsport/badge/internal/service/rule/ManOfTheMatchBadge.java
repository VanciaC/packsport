package com.packsport.badge.internal.service.rule;

import com.packsport.badge.internal.model.BadgeFamily;
import org.springframework.stereotype.Component;

import java.util.List;

/**
 * Spec §5, recognition: man of the match, 1 to 100 times (US-25, ties included).
 */
@Component
public class ManOfTheMatchBadge extends Levels {

    public ManOfTheMatchBadge() {
        super("MAN_OF_THE_MATCH", "Homme du match", BadgeFamily.RECOGNITION, List.of(1, 5, 10, 25, 50, 100),
                count -> count == 1 ? "Être élu homme du match" : "Être élu homme du match " + count + " fois");
    }

    @Override
    public int measure(PlayerRecord record) {
        return (int) record.games().stream().filter(PlayerRecord.Game::manOfTheMatch).count();
    }
}
