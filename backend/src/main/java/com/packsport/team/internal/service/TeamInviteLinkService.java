package com.packsport.team.internal.service;

import com.packsport.player.PlayerDirectory;
import com.packsport.team.internal.model.Team;
import com.packsport.team.internal.model.TeamInvitation;
import com.packsport.team.internal.model.TeamInviteLink;
import com.packsport.team.internal.repository.TeamInvitationRepository;
import com.packsport.team.internal.repository.TeamInviteLinkRepository;
import com.packsport.team.internal.repository.TeamRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.time.Instant;
import java.util.Base64;
import java.util.Optional;
import java.util.UUID;

/**
 * A team's invitation link (US-08): a captain makes one and shares it (WhatsApp, SMS…); whoever
 * opens it signs up or logs in, then joins the team at once, without the captain answering: the
 * link is the captain's consent. One link per team, with no end date; a captain turns it off, or
 * makes a new one, which kills the old.
 */
@Service
@Transactional(readOnly = true)
public class TeamInviteLinkService {

    /** 16 random bytes: 128 bits, out of reach of guessing. */
    private static final int TOKEN_BYTES = 16;
    private static final SecureRandom RANDOM = new SecureRandom();

    private final TeamRepository teams;
    private final TeamInviteLinkRepository links;
    private final TeamInvitationRepository invitations;
    private final PlayerDirectory players;

    public TeamInviteLinkService(TeamRepository teams, TeamInviteLinkRepository links,
            TeamInvitationRepository invitations, PlayerDirectory players) {
        this.teams = teams;
        this.links = links;
        this.invitations = invitations;
        this.players = players;
    }

    /**
     * A captain makes the team's link, or a new one: the link shared before stops working.
     *
     * @return the team, or empty if no team has this id
     * @throws NotCaptainException if the player is not a captain of the team
     */
    @Transactional
    public Optional<Team> renew(UUID teamId, UUID captainId) {
        return teams.findById(teamId).map(team -> {
            checkCaptain(team, captainId);
            Instant now = Instant.now();
            links.findById(teamId).ifPresentOrElse(
                    link -> link.renew(newToken(), captainId, now),
                    () -> links.save(new TeamInviteLink(teamId, newToken(), captainId, now)));
            return team;
        });
    }

    /**
     * A captain turns the link off: opening it then says it is no longer valid. Turning off a
     * team without a link changes nothing.
     *
     * @return false if no team has this id
     * @throws NotCaptainException if the player is not a captain of the team
     */
    @Transactional
    public boolean disable(UUID teamId, UUID captainId) {
        return teams.findById(teamId).map(team -> {
            checkCaptain(team, captainId);
            links.findById(teamId).ifPresent(links::delete);
            return true;
        }).orElse(false);
    }

    /** The token of the team's link, if it has one. Only for its captain and managers to see. */
    public Optional<String> tokenOf(UUID teamId) {
        return links.findById(teamId).map(TeamInviteLink::getToken);
    }

    /** The team a link leads to, as its page shows it. Empty if the link is unknown or turned off. */
    public Optional<TeamLinkPreview> preview(String token) {
        return team(token).map(team -> new TeamLinkPreview(team,
                Optional.ofNullable(team.captainId())
                        .flatMap(players::findProfile)
                        .orElse(null)));
    }

    /**
     * A player opened the link and joins the team as a member. Joining a team one is already in
     * changes nothing; an invitation the player had into it is used up.
     *
     * @return the team, or empty if the link is unknown or turned off
     * @throws IllegalArgumentException if the player is a guest: a guest has no account to join with
     */
    @Transactional
    public Optional<Team> join(String token, UUID playerId) {
        return team(token).map(team -> {
            if (players.isGuest(playerId)) {
                throw new IllegalArgumentException("A guest cannot join a team by a link");
            }
            if (!team.isMember(playerId)) {
                // Managed entity: the new member is written at commit.
                team.addMember(playerId, Instant.now());
            }
            invitations.findById(new TeamInvitation.Key(team.getId(), playerId)).ifPresent(invitations::delete);
            return team;
        });
    }

    private Optional<Team> team(String token) {
        if (token == null || token.isBlank()) {
            return Optional.empty();
        }
        return links.findByToken(token).flatMap(link -> teams.findById(link.getTeamId()));
    }

    private static void checkCaptain(Team team, UUID playerId) {
        if (!team.isManagedBy(playerId)) {
            throw new NotTeamManagerException();
        }
    }

    /** URL-safe, without padding: 22 characters that fit a link as they are. */
    private static String newToken() {
        byte[] bytes = new byte[TOKEN_BYTES];
        RANDOM.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }
}
