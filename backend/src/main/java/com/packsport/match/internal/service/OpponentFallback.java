package com.packsport.match.internal.service;

import com.packsport.match.internal.model.Match;
import com.packsport.player.PlayerDirectory;
import org.springframework.stereotype.Component;

import java.time.Instant;
import java.util.List;
import java.util.UUID;
import java.util.stream.IntStream;

/**
 * #270: what happens when an opponent team declines, or lets its request expire: side B becomes
 * a side composed by hand under the same name, its players stood for by guests ("Joueur 1"...),
 * so the match stays complete and can be validated. It is then "non vérifié". Guests also make
 * up a team that accepts with fewer members than the format.
 */
@Component
class OpponentFallback {

    /** The name of the guests standing for the opponent's players, followed by their number. */
    static final String GUEST_NAME = "Joueur";

    private final PlayerDirectory players;

    OpponentFallback(PlayerDirectory players) {
        this.players = players;
    }

    /** Composes side B by hand. */
    void composeByHand(Match match) {
        match.composeOpponentByHand(guests(match.getPlayersPerSide()));
    }

    /** As many new guests, "Joueur 1" to "Joueur n", standing for players without the app. */
    List<UUID> guests(int count) {
        return IntStream.rangeClosed(1, count)
                .mapToObj(number -> players.registerGuest(GUEST_NAME + " " + number))
                .toList();
    }

    /** Composes side B by hand if its team let the request expire; true if it did. */
    boolean settleIfExpired(Match match, Instant now) {
        if (match.isAwaitingOpponent() && !match.canOpponentAnswer(now)) {
            composeByHand(match);
            return true;
        }
        return false;
    }
}
