package com.packsport.team.internal.service;

import com.packsport.friend.FriendDirectory;
import com.packsport.player.PlayerDirectory;
import com.packsport.player.PlayerProfile;
import com.packsport.sport.SportCatalog;
import com.packsport.sport.UnknownSportException;
import com.packsport.team.internal.model.Team;
import com.packsport.team.internal.model.TeamInvitation;
import com.packsport.team.internal.repository.TeamInvitationRepository;
import com.packsport.team.internal.repository.TeamRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

@Service
@Transactional(readOnly = true)
public class TeamService {

    private final TeamRepository teams;
    private final TeamInvitationRepository invitations;
    private final SportCatalog sports;
    private final PlayerDirectory players;
    private final FriendDirectory friends;

    public TeamService(TeamRepository teams, TeamInvitationRepository invitations, SportCatalog sports,
            PlayerDirectory players, FriendDirectory friends) {
        this.teams = teams;
        this.invitations = invitations;
        this.sports = sports;
        this.players = players;
        this.friends = friends;
    }

    /**
     * Creates a team whose creator becomes captain (US-07).
     *
     * @throws UnknownSportException    if the sport is not active
     * @throws IllegalArgumentException if the creator is unknown or a guest, or the name is invalid
     */
    @Transactional
    public Team create(CreateTeam command) {
        sports.findActive(command.sportCode()).orElseThrow(() -> new UnknownSportException(command.sportCode()));
        if (command.createdBy() != null) {
            if (!players.findMissing(Set.of(command.createdBy())).isEmpty()) {
                throw new IllegalArgumentException("Unknown player: " + command.createdBy());
            }
            // Guests don't use the app (US-12): they can't manage a team.
            if (players.isGuest(command.createdBy())) {
                throw new IllegalArgumentException("A guest cannot create a team");
            }
        }
        return teams.save(new Team(command.sportCode(), command.name(), command.color(), command.createdBy()));
    }

    /**
     * A captain invites one of their friends into the team (#86). Inviting twice changes nothing.
     *
     * @return the invitation, or empty if no team has this id
     * @throws NotCaptainException      if the player is not a captain of the team
     * @throws IllegalArgumentException if the invited player is not the captain's friend (a guest
     *                                  never is), or already in the team
     */
    @Transactional
    public Optional<TeamInvitation> invite(UUID teamId, UUID captainId, UUID playerId) {
        return teams.findById(teamId).map(team -> {
            checkCaptain(team, captainId);
            if (!friends.areFriends(captainId, playerId)) {
                throw new IllegalArgumentException("Only your friends can be invited");
            }
            return invitation(team, captainId, playerId);
        });
    }

    /**
     * A captain invites a player who is not a friend, by their full handle (US-08, US-60):
     * "Hugo#K7Q", never a part of a name.
     *
     * @return the invitation, or empty if no team has this id
     * @throws NotCaptainException      if the player is not a captain of the team
     * @throws IllegalArgumentException if no player with an account has this handle, or they are
     *                                  already in the team
     */
    @Transactional
    public Optional<TeamInvitation> inviteByHandle(UUID teamId, UUID captainId, String handle) {
        return teams.findById(teamId).map(team -> {
            checkCaptain(team, captainId);
            PlayerProfile invited = players.findByHandle(handle)
                    .orElseThrow(() -> new IllegalArgumentException("No player has the handle " + handle));
            return invitation(team, captainId, invited.id());
        });
    }

    /**
     * A captain adds a guest, a player without the app, by name (US-12, US-52): no invitation,
     * since a guest cannot answer one. The guest joins as a member, never as a captain, and is
     * then picked in the team's matches instead of being created again.
     *
     * @return the team, or empty if no team has this id
     * @throws NotCaptainException      if the player is not a captain of the team
     * @throws IllegalArgumentException if the name is blank or too long
     */
    @Transactional
    public Optional<Team> addGuest(UUID teamId, UUID captainId, String name) {
        return teams.findById(teamId).map(team -> {
            checkCaptain(team, captainId);
            // Managed entity: the new member is written at commit, with the guest.
            team.addMember(players.registerGuest(name), Instant.now());
            return team;
        });
    }

    /**
     * A captain takes a member, a guest or a player, out of the team (US-10).
     *
     * @return false if the team does not exist or the player is not in it
     * @throws NotCaptainException      if the player is not a captain of the team
     * @throws IllegalArgumentException if the member is a captain
     */
    @Transactional
    public boolean removeMember(UUID teamId, UUID captainId, UUID playerId) {
        return teams.findById(teamId).map(team -> {
            checkCaptain(team, captainId);
            return team.removeMember(playerId);
        }).orElse(false);
    }

    private static void checkCaptain(Team team, UUID playerId) {
        if (!team.isCaptain(playerId)) {
            throw new NotCaptainException();
        }
    }

    private TeamInvitation invitation(Team team, UUID captainId, UUID playerId) {
        if (team.isMember(playerId)) {
            throw new IllegalArgumentException("The player is already in the team");
        }
        return invitations.findById(new TeamInvitation.Key(team.getId(), playerId))
                .orElseGet(() -> invitations.save(
                        new TeamInvitation(team.getId(), playerId, captainId, Instant.now())));
    }

    /**
     * A captain takes an invitation back.
     *
     * @return false if the team or the invitation does not exist
     * @throws NotCaptainException if the player is not a captain of the team
     */
    @Transactional
    public boolean cancelInvitation(UUID teamId, UUID captainId, UUID playerId) {
        Optional<Team> team = teams.findById(teamId);
        if (team.isEmpty()) {
            return false;
        }
        checkCaptain(team.get(), captainId);
        return deleteInvitation(teamId, playerId);
    }

    /**
     * The invited player accepts and joins the team as a member.
     *
     * @return the team, or empty if the player has no invitation to it
     */
    @Transactional
    public Optional<Team> accept(UUID teamId, UUID playerId) {
        return invitations.findById(new TeamInvitation.Key(teamId, playerId)).flatMap(invitation -> {
            invitations.delete(invitation);
            return teams.findById(teamId).map(team -> {
                // Managed entity: the new member is written at commit.
                team.addMember(playerId, Instant.now());
                return team;
            });
        });
    }

    /** @return false if the player has no invitation to this team */
    @Transactional
    public boolean decline(UUID teamId, UUID playerId) {
        return deleteInvitation(teamId, playerId);
    }

    /** The invitations a player has not answered yet, latest first. */
    public List<ReceivedTeamInvitation> invitationsOf(UUID playerId) {
        List<TeamInvitation> received = invitations.findByPlayerIdOrderByCreatedAtDesc(playerId);
        Map<UUID, PlayerProfile> inviters = players.findProfiles(
                received.stream().map(TeamInvitation::getInvitedBy).toList());
        return received.stream()
                .flatMap(invitation -> teams.findById(invitation.getTeamId()).stream()
                        .map(team -> new ReceivedTeamInvitation(team, inviters.get(invitation.getInvitedBy()),
                                invitation.getCreatedAt())))
                .toList();
    }

    /** The teams a player belongs to, by name, with their members and, for a captain, who is invited. */
    public List<TeamDetails> findMine(UUID playerId) {
        return teams.findByMember(playerId).stream().map(team -> details(team, playerId)).toList();
    }

    /** A team as the viewer sees it: the pending invitations only for its captains. */
    public TeamDetails details(Team team, UUID viewerId) {
        List<TeamInvitation> pending = team.isCaptain(viewerId)
                ? invitations.findByTeamIdOrderByCreatedAt(team.getId())
                : List.of();
        Set<UUID> ids = new HashSet<>();
        team.getMembers().forEach(member -> ids.add(member.getPlayerId()));
        pending.forEach(invitation -> ids.add(invitation.getPlayerId()));
        return new TeamDetails(team, players.findProfiles(ids), pending);
    }

    private boolean deleteInvitation(UUID teamId, UUID playerId) {
        return invitations.findById(new TeamInvitation.Key(teamId, playerId))
                .map(invitation -> {
                    invitations.delete(invitation);
                    return true;
                })
                .orElse(false);
    }

    public Optional<Team> findById(UUID id) {
        return teams.findById(id);
    }

    public long count() {
        return teams.count();
    }
}
