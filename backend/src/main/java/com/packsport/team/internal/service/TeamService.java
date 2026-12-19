package com.packsport.team.internal.service;

import com.packsport.friend.FriendDirectory;
import com.packsport.media.CropArea;
import com.packsport.media.ImageFormat;
import com.packsport.media.ImageLibrary;
import com.packsport.media.StoredImage;
import com.packsport.player.PlayerDirectory;
import com.packsport.player.PlayerProfile;
import com.packsport.sport.SportCatalog;
import com.packsport.sport.UnknownSportException;
import com.packsport.team.TeamNotice;
import com.packsport.team.internal.model.Team;
import com.packsport.team.internal.model.TeamColor;
import com.packsport.team.internal.model.TeamInvitation;
import com.packsport.team.internal.model.TeamRole;
import com.packsport.team.internal.repository.TeamInvitationRepository;
import com.packsport.team.internal.repository.TeamInviteLinkRepository;
import com.packsport.team.internal.repository.TeamRepository;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

@Service
@Transactional(readOnly = true)
public class TeamService {

    private final TeamRepository teams;
    private final TeamInvitationRepository invitations;
    private final TeamInviteLinkRepository links;
    private final SportCatalog sports;
    private final PlayerDirectory players;
    private final FriendDirectory friends;
    private final TeamTagGenerator tags;
    private final ImageLibrary images;
    private final ApplicationEventPublisher events;

    /** With 32,768 tags per name, hitting this many taken tags in a row means something is wrong. */
    private static final int TAG_ATTEMPTS = 20;

    public TeamService(TeamRepository teams, TeamInvitationRepository invitations, TeamInviteLinkRepository links,
            SportCatalog sports, PlayerDirectory players, FriendDirectory friends, TeamTagGenerator tags,
            ImageLibrary images, ApplicationEventPublisher events) {
        this.events = events;
        this.teams = teams;
        this.invitations = invitations;
        this.links = links;
        this.sports = sports;
        this.players = players;
        this.friends = friends;
        this.tags = tags;
        this.images = images;
    }

    /**
     * Creates a team whose creator becomes captain (US-07), with a random tag free for its name
     * (US-53). The unique index stays the last guard if two teams draw the same tag at once.
     *
     * @throws UnknownSportException    if the sport is not active
     * @throws IllegalArgumentException if the creator is unknown or a guest, or the name is invalid
     * @throws IllegalStateException    if no free tag was found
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
        for (int attempt = 0; attempt < TAG_ATTEMPTS; attempt++) {
            Team team = new Team(command.sportCode(), command.name(), command.color(), command.createdBy(),
                    tags.next());
            if (!teams.existsByHandle(team.getName(), team.getTag())) {
                return teams.save(team);
            }
        }
        throw new IllegalStateException("No free tag found for the team " + command.name());
    }

    /**
     * The teams a full handle leads to (US-53): the team with this handle, then the teams of the
     * player with this handle, each once. Never a part of a name: no list of every "Bleus" of the
     * app. Empty when the text is not a full handle or leads nowhere.
     */
    public List<Team> findByHandle(String handle) {
        int hash = handle == null ? -1 : handle.lastIndexOf('#');
        if (hash < 0) {
            return List.of();
        }
        String name = handle.substring(0, hash).strip();
        String tag = handle.substring(hash + 1).strip().toUpperCase(Locale.ROOT);
        if (name.isEmpty() || tag.length() != Team.TAG_LENGTH) {
            return List.of();
        }
        Map<UUID, Team> found = new LinkedHashMap<>();
        teams.findByHandle(name, tag).ifPresent(team -> found.put(team.getId(), team));
        players.findByHandle(name + "#" + tag)
                .ifPresent(player -> teams.findByMember(player.id()).forEach(team -> found.putIfAbsent(team.getId(), team)));
        return List.copyOf(found.values());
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
            checkManager(team, captainId);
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
            checkManager(team, captainId);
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
            checkManager(team, captainId);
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
            checkManager(team, captainId);
            if (team.roleOf(playerId).filter(role -> role == TeamRole.MANAGER).isPresent()) {
                checkCaptain(team, captainId);
            }
            return team.removeMember(playerId);
        }).orElse(false);
    }

    /**
     * A captain renames the team and picks its colour (US-07). The tag stays: another team with the
     * same name and tag makes the new name unavailable.
     *
     * @param name  the new name, or null to keep it
     * @param color the new colour; null takes it off
     * @return empty if the team does not exist
     * @throws NotCaptainException      if the player is not a captain of the team
     * @throws IllegalArgumentException if the name is invalid or taken with this tag
     */
    @Transactional
    public Optional<Team> update(UUID teamId, UUID captainId, String name, TeamColor color) {
        return teams.findById(teamId).map(team -> {
            checkManager(team, captainId);
            if (name != null) {
                teams.findByHandle(name.strip(), team.getTag())
                        .filter(other -> !other.getId().equals(teamId))
                        .ifPresent(other -> {
                            throw new IllegalArgumentException("Another team already has this name and tag");
                        });
                team.rename(name);
            }
            team.changeColor(color);
            return team;
        });
    }

    /**
     * A captain sets the team's crest (#175) from an upload; the previous crest is deleted. A
     * rejected upload changes nothing.
     *
     * @param crop the area the captain framed; null to crop around the center
     * @return empty if the team does not exist
     * @throws NotCaptainException                    if the player is not a captain of the team
     * @throws com.packsport.media.InvalidImageException if the upload is not an image the API reads
     */
    @Transactional
    public Optional<Team> changeCrest(UUID teamId, UUID captainId, byte[] upload, CropArea crop) {
        return teams.findById(teamId).map(team -> {
            checkManager(team, captainId);
            StoredImage crest = images.store(upload, ImageFormat.TEAM_CREST, crop);
            UUID previous = team.changeCrest(crest.id());
            if (previous != null) {
                images.delete(previous);
            }
            return team;
        });
    }

    /**
     * A captain takes the crest off (#175).
     *
     * @return empty if the team does not exist
     * @throws NotCaptainException if the player is not a captain of the team
     */
    @Transactional
    public Optional<Team> removeCrest(UUID teamId, UUID captainId) {
        return teams.findById(teamId).map(team -> {
            checkManager(team, captainId);
            UUID previous = team.changeCrest(null);
            if (previous != null) {
                images.delete(previous);
            }
            return team;
        });
    }

    /**
     * A captain names a member captain, with the same rights, or makes a captain a member again
     * (US-10).
     *
     * @return false if the team does not exist or the player is not in it
     * @throws NotCaptainException                                      if the player is not a captain
     * @throws IllegalArgumentException                                 if a guest would become captain
     * @throws com.packsport.team.internal.model.CaptainMustHandOverException if no captain would be left
     */
    @Transactional
    public boolean changeRole(UUID teamId, UUID captainId, UUID playerId, TeamRole role) {
        return teams.findById(teamId).map(team -> {
            checkCaptain(team, captainId);
            if (role == TeamRole.MANAGER) {
                checkNotGuest(playerId, "A guest cannot be a manager");
            }
            return team.changeRole(playerId, role);
        }).orElse(false);
    }

    /**
     * The captain hands the armband over to another member (US-10), who becomes captain; the former
     * captain stays as a manager, and may then leave the team.
     *
     * @return false if the team does not exist or the player is not in it
     * @throws NotCaptainException      if the player is not the captain
     * @throws IllegalArgumentException if the new captain is a guest, or the captain already
     */
    @Transactional
    public boolean handOver(UUID teamId, UUID captainId, UUID playerId) {
        return teams.findById(teamId).map(team -> {
            checkCaptain(team, captainId);
            checkNotGuest(playerId, "A guest cannot be the captain");
            return team.handOver(playerId);
        }).orElse(false);
    }

    private void checkNotGuest(UUID playerId, String message) {
        if (players.findProfile(playerId).map(PlayerProfile::guest).orElse(false)) {
            throw new IllegalArgumentException(message);
        }
    }

    /**
     * A member leaves the team (US-10) and keeps their past matches.
     *
     * @return false if the team does not exist or the player is not in it
     * @throws com.packsport.team.internal.model.CaptainMustHandOverException if they are its only captain
     */
    @Transactional
    public boolean leave(UUID teamId, UUID playerId) {
        return teams.findById(teamId).map(team -> team.leave(playerId)).orElse(false);
    }

    /**
     * A captain deletes the team (US-07). Played matches stay, their side keeping its name without
     * the team (the foreign key sets it to null); the members, invitations, invitation link and
     * challenges go with the team (foreign keys on cascade); the crest is deleted.
     *
     * @return false if the team does not exist
     * @throws NotCaptainException if the player is not a captain of the team
     */
    @Transactional
    public boolean delete(UUID teamId, UUID captainId) {
        return teams.findById(teamId).map(team -> {
            checkCaptain(team, captainId);
            UUID crest = team.getCrestImageId();
            teams.delete(team);
            if (crest != null) {
                images.delete(crest);
            }
            return true;
        }).orElse(false);
    }

    private static void checkManager(Team team, UUID playerId) {
        if (!team.isManagedBy(playerId)) {
            throw new NotTeamManagerException();
        }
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
                .orElseGet(() -> {
                    TeamInvitation sent = invitations.save(
                            new TeamInvitation(team.getId(), playerId, captainId, Instant.now()));
                    // #382: heard once the transaction commits; inviting again sends nothing.
                    events.publishEvent(new TeamNotice.Invited(team.getId(), team.getName(), playerId));
                    return sent;
                });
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
        checkManager(team.get(), captainId);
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

    /** A team as the viewer sees it: the pending invitations and the invitation link only for its captain and managers. */
    public TeamDetails details(Team team, UUID viewerId) {
        boolean captain = team.isManagedBy(viewerId);
        List<TeamInvitation> pending = captain
                ? invitations.findByTeamIdOrderByCreatedAt(team.getId())
                : List.of();
        String inviteToken = captain
                ? links.findById(team.getId()).map(link -> link.getToken()).orElse(null)
                : null;
        Set<UUID> ids = new HashSet<>();
        team.getMembers().forEach(member -> ids.add(member.getPlayerId()));
        pending.forEach(invitation -> ids.add(invitation.getPlayerId()));
        return new TeamDetails(team, players.findProfiles(ids), pending, inviteToken);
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
