package com.packsport.team.internal.service;

import com.packsport.player.GuestClaimLink;
import com.packsport.player.PlayerDirectory;
import com.packsport.team.internal.repository.TeamRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Optional;
import java.util.UUID;

/**
 * A team's guests in US-52: a captain makes the link a guest of the team uses to take back their
 * profile, like a match's creator.
 */
@Service
@Transactional(readOnly = true)
public class TeamGuestClaimService {

    private final TeamRepository teams;
    private final PlayerDirectory players;

    public TeamGuestClaimService(TeamRepository teams, PlayerDirectory players) {
        this.teams = teams;
        this.players = players;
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
            if (!team.isManagedBy(captainId)) {
                throw new NotTeamManagerException();
            }
            if (!team.isMember(guestId)) {
                throw new IllegalArgumentException("This player is not in the team");
            }
            return players.createGuestClaim(guestId, captainId);
        });
    }
}
