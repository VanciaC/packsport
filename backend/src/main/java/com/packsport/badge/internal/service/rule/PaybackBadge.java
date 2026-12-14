package com.packsport.badge.internal.service.rule;

import com.packsport.badge.internal.model.BadgeFamily;
import com.packsport.match.MatchResult;
import org.springframework.stereotype.Component;

import java.util.List;

/**
 * Secret: a defeat, then a win in the next match with the score the other way round.
 */
@Component
public class PaybackBadge extends OneLevel {

    public PaybackBadge() {
        super("PAYBACK", "Retour de bâton", BadgeFamily.SECRET,
                "Gagner sur le score inverse de ta défaite précédente");
    }

    @Override
    boolean earned(PlayerRecord record) {
        List<PlayerRecord.Game> games = record.games();
        for (int i = 1; i < games.size(); i++) {
            PlayerRecord.Game lost = games.get(i - 1);
            PlayerRecord.Game won = games.get(i);
            if (lost.result() == MatchResult.LOSS && Games.won(won) && won.goalsFor() == lost.goalsAgainst()
                    && won.goalsAgainst() == lost.goalsFor()) {
                return true;
            }
        }
        return false;
    }

    @Override
    public boolean secret() {
        return true;
    }
}
