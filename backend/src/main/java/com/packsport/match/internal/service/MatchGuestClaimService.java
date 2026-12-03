package com.packsport.match.internal.service;

import com.packsport.match.internal.model.Match;
import com.packsport.match.internal.repository.MatchRepository;
import com.packsport.player.GuestClaimLink;
import com.packsport.player.GuestMergeConflictException;
import com.packsport.player.GuestMerging;
import com.packsport.player.PlayerDirectory;
import com.packsport.sport.Side;
import jakarta.persistence.EntityManager;
import org.springframework.context.event.EventListener;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.sql.Timestamp;
import java.time.Instant;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

/**
 * A guest's matches in US-52: the creator of a match makes the link a guest of it uses to take
 * back their profile, and when that guest merges into an existing account, their places in
 * matches move to it.
 */
@Service
@Transactional(readOnly = true)
public class MatchGuestClaimService {

    private final MatchRepository matches;
    private final PlayerDirectory players;
    private final EntityManager entityManager;

    public MatchGuestClaimService(MatchRepository matches, PlayerDirectory players, EntityManager entityManager) {
        this.matches = matches;
        this.players = players;
        this.entityManager = entityManager;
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

    /**
     * The guest's places in matches become the account's. With ON UPDATE CASCADE (V35), their
     * stats, the ratings and votes they received and the "pas assez vu" follow in the same
     * statement. Refused if both played one of the same matches; an invitation the account had to
     * one of the guest's matches is dropped, since they now play it.
     *
     * <p>
     * First of the listeners: the check for a shared match runs before any module writes.
     *
     * @throws GuestMergeConflictException if the guest and the player played the same match
     */
    @EventListener
    @Order(Ordered.HIGHEST_PRECEDENCE)
    public void onGuestMerging(GuestMerging event) {
        List<?> shared = entityManager.createNativeQuery("""
                        select m.played_at from match_player g
                        join match_player p on p.match_id = g.match_id
                        join match m on m.id = g.match_id
                        where g.player_id = :guest and p.player_id = :player
                        order by m.played_at""")
                .setParameter("guest", event.guestId())
                .setParameter("player", event.playerId())
                .getResultList();
        if (!shared.isEmpty()) {
            throw new GuestMergeConflictException(shared.stream().map(MatchGuestClaimService::instant).toList());
        }
        entityManager.flush();
        entityManager.createNativeQuery("""
                        delete from match_invitation where player_id = :player
                        and match_id in (select match_id from match_player where player_id = :guest)""")
                .setParameter("guest", event.guestId())
                .setParameter("player", event.playerId())
                .executeUpdate();
        entityManager.createNativeQuery("update match_player set player_id = :player where player_id = :guest")
                .setParameter("guest", event.guestId())
                .setParameter("player", event.playerId())
                .executeUpdate();
        // Matches already loaded would show the guest still: forget them.
        entityManager.clear();
    }

    /** A timestamptz read by a native query, whatever type the driver gives it. */
    private static Instant instant(Object value) {
        return switch (value) {
            case Instant instant -> instant;
            case OffsetDateTime dateTime -> dateTime.toInstant();
            case Timestamp timestamp -> timestamp.toInstant();
            default -> throw new IllegalStateException("Unexpected date type: " + value.getClass());
        };
    }
}
