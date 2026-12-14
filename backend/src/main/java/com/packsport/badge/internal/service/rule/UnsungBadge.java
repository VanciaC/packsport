package com.packsport.badge.internal.service.rule;

import com.packsport.badge.internal.model.BadgeFamily;
import org.springframework.stereotype.Component;

/**
 * Recognition: man of the match without a goal or an assist.
 */
@Component
public class UnsungBadge extends OneLevel {

    public UnsungBadge() {
        super("UNSUNG", "Homme de l’ombre", BadgeFamily.RECOGNITION,
                "Être élu homme du match sans marquer ni faire de passe");
    }

    @Override
    boolean earned(PlayerRecord record) {
        return record.games().stream().anyMatch(game -> game.manOfTheMatch() && game.goals() == 0 && game.assists() == 0);
    }
}
