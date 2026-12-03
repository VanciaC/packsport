package com.packsport.match.internal.service;

import com.packsport.match.internal.model.Match;
import com.packsport.match.internal.repository.MatchRepository;
import com.packsport.player.GuestClaimLink;
import com.packsport.player.PlayerDirectory;
import com.packsport.sport.Side;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Optional;
import java.util.UUID;

/**
 * A guest's matches in US-52: the creator of a match makes the link a guest of it uses to take
 * back their profile.
 */
@Service
@Transactional(readOnly = true)
public class MatchGuestClaimService {

    private final MatchRepository matches;
    private final PlayerDirectory players;

    public MatchGuestClaimService(MatchRepository matches, PlayerDirectory players) {
        this.matches = matches;
        this.players = players;
    }

    /**
     * The match's creator makes a link for one of its guests; the one made before stops working.
     *
     * @return the link, or empty if no match has this id
     * @throws NotMatchCreatorException if the player did not create the match
     * @throws IllegalArgumentException if the player is not a guest of the match
     */
    @Transactional
    public Optional<GuestClaimLink> claimLink(UUID matchId, UUID guestId, UUID by) {
        return matches.findById(matchId).map(match -> {
            if (!match.getCreatedBy().equals(by)) {
                throw new NotMatchCreatorException();
            }
            if (!plays(match, guestId)) {
                throw new IllegalArgumentException("This player is not in the match");
            }
            return players.createGuestClaim(guestId, by);
        });
    }

    private static boolean plays(Match match, UUID playerId) {
        return match.playerIds(Side.A).contains(playerId) || match.playerIds(Side.B).contains(playerId);
    }
}
