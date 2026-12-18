package com.packsport.match.internal.service;

import com.packsport.match.TeamRosters;
import com.packsport.match.internal.model.Match;
import com.packsport.match.internal.repository.MatchRepository;
import com.packsport.player.PlayerDirectory;
import com.packsport.sport.Side;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.Collection;
import java.util.Optional;
import java.util.UUID;

/**
 * Editing the line-up of a match to come (#210, US-53): the manager of a side (its referent, its
 * team's captain or managers, #349, or the creator) adds a guest, someone without the app, or takes out a player who won't come.
 * Friends with the app join through invitations (US-54). Nothing changes after kickoff.
 */
@Service
@Transactional(readOnly = true)
public class MatchLineupService {

    private final MatchRepository matches;
    private final MatchInvitationService invitations;
    private final PlayerDirectory players;
    private final TeamRosters rosters;

    public MatchLineupService(MatchRepository matches, MatchInvitationService invitations, PlayerDirectory players,
            TeamRosters rosters) {
        this.rosters = rosters;
        this.matches = matches;
        this.invitations = invitations;
        this.players = players;
    }

    /**
     * Adds a guest to a side: a new player without an account (US-12). Also on a match already
     * played, until it is validated (#269): an invited player declined or a friend withdrew, and
     * the side must be complete to validate.
     *
     * @return the match, or empty if no match has this id
     * @throws NotSideManagerException  if the player does not manage this side
     * @throws LineupClosedException    if the match is validated
     * @throws IllegalArgumentException if the name is blank or too long, or the side is full,
     *                                  pending invitations included
     */
    @Transactional
    public Optional<Match> addGuest(UUID matchId, Side side, String name, UUID by) {
        return matches.findById(matchId).map(match -> {
            Instant now = Instant.now();
            if (match.isValidated(now)) {
                throw new LineupClosedException();
            }
            if (!match.manages(by, side, rosters.managedBy(by))) {
                throw new NotSideManagerException(side);
            }
            // Invitations hold their spot (US-54): a guest only takes a free one.
            if (invitations.freeSpots(match, side) <= 0) {
                throw new IllegalArgumentException("Side " + side + " is full, pending invitations included");
            }
            // Managed entity: the new player is written at commit, the guest with it.
            match.addPlayer(players.registerGuest(name), side, now);
            return match;
        });
    }

    /**
     * Takes a player out of the match. The side's referent stays: they manage it.
     *
     * @return the match, or empty if no match has this id
     * @throws NotSideManagerException  if the player asking does not manage the side of the one taken out
     * @throws LineupClosedException    if the match is already played
     * @throws IllegalArgumentException if the player is not in the match, or is the side's referent
     */
    @Transactional
    public Optional<Match> removePlayer(UUID matchId, UUID playerId, UUID by) {
        return matches.findById(matchId).map(match -> {
            Instant now = Instant.now();
            Side side = match.sideOf(playerId)
                    .orElseThrow(() -> new IllegalArgumentException("The player is not in the match"));
            checkCanEdit(match, side, by, rosters.managedBy(by), now);
            match.removePlayer(playerId, now);
            return match;
        });
    }

    private static void checkCanEdit(Match match, Side side, UUID by, Collection<UUID> teamsRepresented,
            Instant now) {
        if (!match.isUpcoming(now)) {
            throw new LineupClosedException();
        }
        if (!match.manages(by, side, teamsRepresented)) {
            throw new NotSideManagerException(side);
        }
    }
}
