package com.packsport.match.internal.service;

import com.packsport.friend.FriendDirectory;
import com.packsport.match.internal.model.Match;
import com.packsport.match.internal.model.MatchInvitation;
import com.packsport.match.internal.repository.MatchInvitationRepository;
import com.packsport.match.internal.repository.MatchRepository;
import com.packsport.player.PlayerDirectory;
import com.packsport.player.PlayerProfile;
import com.packsport.sport.Side;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.stream.Collectors;

/**
 * Inviting a friend to a match (US-54, #86). The creator, or a player of the match, invites one of
 * their friends to a side; a pending invitation holds a spot there, so a side never goes over its
 * size. Accepting puts the friend on that side like any player; declining frees the spot. An
 * invitation sent before kickoff expires at kickoff; one sent with a match already played (#269,
 * "As-tu joué ce match ?") has two days, until the match is validated. An expired invitation holds
 * nothing and cannot be accepted.
 */
@Service
@Transactional(readOnly = true)
public class MatchInvitationService {

    private final MatchRepository matches;
    private final MatchInvitationRepository invitations;
    private final FriendDirectory friends;
    private final PlayerDirectory players;
    private final MatchNotices notices;

    public MatchInvitationService(MatchRepository matches, MatchInvitationRepository invitations,
            FriendDirectory friends, PlayerDirectory players, MatchNotices notices) {
        this.notices = notices;
        this.matches = matches;
        this.invitations = invitations;
        this.friends = friends;
        this.players = players;
    }

    /**
     * Invites a friend to a side. Inviting again to the same side changes nothing; to the other
     * side, it moves the invitation if that side has room.
     *
     * @return the invitation, or empty if no match has this id
     * @throws IllegalArgumentException       if the inviter is neither the creator nor a player of
     *                                        the match, the invited player is not their friend (a
     *                                        guest never is) or already plays, or the side is full
     * @throws MatchInvitationClosedException if the match is already played
     */
    @Transactional
    public Optional<MatchInvitation> invite(UUID matchId, UUID inviterId, UUID playerId, Side side) {
        return matches.findById(matchId).map(match -> {
            checkCanInvite(match, inviterId);
            if (!friends.areFriends(inviterId, playerId)) {
                throw new IllegalArgumentException("Only your friends can be invited");
            }
            return invitation(match, inviterId, playerId, side);
        });
    }

    /**
     * Invites a player who is not a friend, by their full handle ("Hugo#K7Q") (US-54, US-60):
     * never a part of a name. Same rules as {@link #invite} otherwise.
     *
     * @return the invitation, or empty if no match has this id
     * @throws IllegalArgumentException       if no player with an account has this handle, or as
     *                                        for {@link #invite}
     * @throws MatchInvitationClosedException if the match is already played
     */
    @Transactional
    public Optional<MatchInvitation> inviteByHandle(UUID matchId, UUID inviterId, String handle, Side side) {
        return matches.findById(matchId).map(match -> {
            checkCanInvite(match, inviterId);
            PlayerProfile invited = players.findByHandle(handle)
                    .orElseThrow(() -> new IllegalArgumentException("No player has the handle " + handle));
            return invitation(match, inviterId, invited.id(), side);
        });
    }

    private static void checkCanInvite(Match match, UUID inviterId) {
        if (!match.isUpcoming(Instant.now())) {
            throw new MatchInvitationClosedException();
        }
        if (!match.getCreatedBy().equals(inviterId) && !match.attended(inviterId)) {
            throw new IllegalArgumentException("Only the creator or a player of the match can invite");
        }
    }

    private MatchInvitation invitation(Match match, UUID inviterId, UUID playerId, Side side) {
        if (match.attended(playerId)) {
            throw new IllegalArgumentException("The player is already in the match");
        }
        UUID matchId = match.getId();
        Optional<MatchInvitation> existing = invitations.findById(new MatchInvitation.Key(matchId, playerId));
        if (existing.isPresent() && existing.get().getSide() == side) {
            return existing.get();
        }
        existing.ifPresent(invitations::delete);
        if (freeSpots(match, side) <= 0) {
            throw new IllegalArgumentException("Side " + side + " is full, pending invitations included");
        }
        // flush: the old row must be gone before the new one with the same key is inserted.
        invitations.flush();
        MatchInvitation sent = invitations.save(new MatchInvitation(matchId, playerId, side, inviterId, Instant.now()));
        notices.invited(List.of(sent));
        return sent;
    }

    /**
     * Takes an invitation back: the player who sent it, or the match's creator.
     *
     * @return false if there is no such invitation
     * @throws IllegalArgumentException if the player is neither
     */
    @Transactional
    public boolean cancel(UUID matchId, UUID byId, UUID playerId) {
        Optional<MatchInvitation> invitation = invitations.findById(new MatchInvitation.Key(matchId, playerId));
        if (invitation.isEmpty()) {
            return false;
        }
        boolean creator = matches.findById(matchId).map(match -> match.getCreatedBy().equals(byId)).orElse(false);
        if (!creator && !invitation.get().getInvitedBy().equals(byId)) {
            throw new IllegalArgumentException("Only the player who invited, or the creator, can cancel");
        }
        invitations.delete(invitation.get());
        return true;
    }

    /**
     * The invited player accepts and joins the side.
     *
     * @return the match, or empty if the player has no invitation to it
     * @throws MatchInvitationClosedException if the match is already played
     */
    @Transactional
    public Optional<Match> accept(UUID matchId, UUID playerId) {
        return invitations.findById(new MatchInvitation.Key(matchId, playerId)).flatMap(invitation ->
                matches.findById(matchId).map(match -> {
                    Instant now = Instant.now();
                    if (!invitation.isOpen(match, now)) {
                        throw new MatchInvitationClosedException();
                    }
                    invitations.delete(invitation);
                    // Managed entity: the new player is written at commit.
                    match.addPlayer(playerId, invitation.getSide(), now);
                    return match;
                }));
    }

    /** @return false if the player has no invitation to this match */
    @Transactional
    public boolean decline(UUID matchId, UUID playerId) {
        return invitations.findById(new MatchInvitation.Key(matchId, playerId))
                .map(invitation -> {
                    invitations.delete(invitation);
                    return true;
                })
                .orElse(false);
    }

    /** The invitations a player can still answer, latest first: expired ones left out. */
    public List<ReceivedMatchInvitation> invitationsOf(UUID playerId) {
        Instant now = Instant.now();
        List<MatchInvitation> received = invitations.findByPlayerIdOrderByCreatedAtDesc(playerId);
        Map<UUID, PlayerProfile> inviters = players.findProfiles(
                received.stream().map(MatchInvitation::getInvitedBy).toList());
        return received.stream()
                .flatMap(invitation -> matches.findById(invitation.getMatchId()).stream()
                        .filter(match -> invitation.isOpen(match, now))
                        .map(match -> new ReceivedMatchInvitation(match, invitation,
                                inviters.get(invitation.getInvitedBy()))))
                .toList();
    }

    /** The pending invitations of a match still open, oldest first. */
    public List<MatchInvitation> pendingOf(Match match) {
        Instant now = Instant.now();
        return invitations.findByMatchIdOrderByCreatedAt(match.getId()).stream()
                .filter(invitation -> invitation.isOpen(match, now))
                .toList();
    }

    /** The pending invitations still open of several matches, by match id. */
    public Map<UUID, List<MatchInvitation>> pendingOf(List<Match> found) {
        if (found.isEmpty()) {
            return Map.of();
        }
        Instant now = Instant.now();
        Map<UUID, Match> byId = found.stream().collect(Collectors.toMap(Match::getId, match -> match, (a, b) -> a));
        return invitations.findByMatchIdIn(List.copyOf(byId.keySet())).stream()
                .filter(invitation -> invitation.isOpen(byId.get(invitation.getMatchId()), now))
                .collect(Collectors.groupingBy(MatchInvitation::getMatchId));
    }

    /** Spots left on a side once its players and open invitations are counted. */
    int freeSpots(Match match, Side side) {
        Instant now = Instant.now();
        long pending = invitations.findByMatchIdOrderByCreatedAt(match.getId()).stream()
                .filter(invitation -> invitation.getSide() == side && invitation.isOpen(match, now))
                .count();
        return (int) (match.maxPlayersPerSide() - match.playerIds(side).size() - pending);
    }
}
