package com.packsport.team.internal.service;

import com.packsport.player.GuestClaimLink;
import com.packsport.player.GuestMerging;
import com.packsport.player.PlayerDirectory;
import com.packsport.team.internal.repository.TeamRepository;
import jakarta.persistence.EntityManager;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Optional;
import java.util.UUID;

/**
 * A team's guests in US-52: a captain makes the link a guest of the team uses to take back their
 * profile, like a match's creator; when that guest merges into an existing account, their places
 * in teams move to it.
 */
@Service
@Transactional(readOnly = true)
public class TeamGuestClaimService {

    private final TeamRepository teams;
    private final PlayerDirectory players;
    private final EntityManager entityManager;

    public TeamGuestClaimService(TeamRepository teams, PlayerDirectory players, EntityManager entityManager) {
        this.teams = teams;
        this.players = players;
        this.entityManager = entityManager;
    }

    /**
     * A captain makes a link for one of the team's guests; the one made before stops working.
     *
     * @return the link, or empty if no team has this id
     * @throws NotCaptainException      if the player is not a captain of the team
     * @throws IllegalArgumentException if the player is not a guest of the team
     */
    @Transactional
    public Optional<GuestClaimLink> claimLink(UUID teamId, UUID guestId, UUID captainId) {
        return teams.findById(teamId).map(team -> {
            if (!team.isCaptain(captainId)) {
                throw new NotCaptainException();
            }
            if (!team.isMember(guestId)) {
                throw new IllegalArgumentException("This player is not in the team");
            }
            return players.createGuestClaim(guestId, captainId);
        });
    }

    /**
     * The guest's places in teams become the account's. In a team both were in, the account keeps
     * its own place and role, and the guest's goes; an invitation the account had into one of the
     * guest's teams is dropped, since they are now in.
     */
    @EventListener
    public void onGuestMerging(GuestMerging event) {
        entityManager.flush();
        entityManager.createNativeQuery("""
                        delete from team_member where player_id = :guest
                        and team_id in (select team_id from team_member where player_id = :player)""")
                .setParameter("guest", event.guestId())
                .setParameter("player", event.playerId())
                .executeUpdate();
        entityManager.createNativeQuery("update team_member set player_id = :player where player_id = :guest")
                .setParameter("guest", event.guestId())
                .setParameter("player", event.playerId())
                .executeUpdate();
        entityManager.createNativeQuery("""
                        delete from team_invitation where player_id = :player
                        and team_id in (select team_id from team_member where player_id = :player)""")
                .setParameter("player", event.playerId())
                .executeUpdate();
        // Teams already loaded would show the guest still: forget them.
        entityManager.clear();
    }
}
