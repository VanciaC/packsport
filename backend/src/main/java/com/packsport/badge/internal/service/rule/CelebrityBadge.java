package com.packsport.badge.internal.service.rule;

import com.packsport.badge.internal.model.BadgeFamily;
import org.springframework.stereotype.Component;

import java.util.List;

/**
 * Recognition: rated by 30 to 200 players.
 */
@Component
public class CelebrityBadge extends Levels {

    public CelebrityBadge() {
        super("CELEBRITY", "Célébrité", BadgeFamily.RECOGNITION, List.of(30, 50, 75, 100, 150, 200),
                count -> "Être noté par " + count + " joueurs différents");
    }

    @Override
    public int measure(PlayerRecord record) {
        return record.distinctRaters();
    }
}
