package com.packsport.match.internal.web;

import com.packsport.account.CurrentPlayer;
import com.packsport.match.internal.service.PlayersMetService;
import com.packsport.player.Sex;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

/** #358: the players met in matches, suggested as friends on the friends page. */
@RestController
class PlayersMetController {

    private final PlayersMetService playersMet;

    PlayersMetController(PlayersMetService playersMet) {
        this.playersMet = playersMet;
    }

    /**
     * A player met, to ask as a friend.
     *
     * @param photoUrl relative to the API; null if none
     * @param sex      null when not defined, for grammatical agreement
     * @param together matches played on the same side
     * @param against  matches played on the other side
     */
    record PlayerMetResponse(UUID playerId, String displayName, String handle, String photoUrl, Sex sex,
            int together, int against, Instant lastMet) {
    }

    /**
     * The players with an account met in a match already played, not friends yet and no request
     * pending: the most matches in common first; at most ten.
     */
    @GetMapping("/api/me/friend-suggestions")
    List<PlayerMetResponse> suggestions(@CurrentPlayer UUID playerId) {
        return playersMet.suggestions(playerId).stream()
                .map(met -> new PlayerMetResponse(met.profile().id(), met.profile().displayName(),
                        met.profile().handle(), met.profile().photoUrl(), met.profile().sex(),
                        met.together(), met.against(), met.lastMet()))
                .toList();
    }
}
