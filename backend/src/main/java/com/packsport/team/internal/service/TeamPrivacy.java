package com.packsport.team.internal.service;

import com.packsport.player.PersonalDataSection;
import com.packsport.player.PlayerDeleting;
import com.packsport.player.PlayerDirectory;
import com.packsport.team.internal.model.Team;
import com.packsport.team.internal.model.TeamMember;
import com.packsport.team.internal.model.TeamRole;
import com.packsport.team.internal.repository.TeamInvitationRepository;
import com.packsport.team.internal.repository.TeamRepository;
import jakarta.persistence.EntityManager;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.Comparator;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

/**
 * US-06 for teams: the player's teams in the export; on deletion, they leave every team and their
 * invitations go. A team whose only captain leaves gets the member who joined first as captain;
 * with only guests left, no one can lead it, and it is deleted (its matches keep their players).
 */
@Component
@Transactional(readOnly = true)
class TeamPrivacy implements PersonalDataSection {

    private final TeamRepository teams;
    private final TeamInvitationRepository invitations;
    private final PlayerDirectory players;
    private final EntityManager entityManager;

    TeamPrivacy(TeamRepository teams, TeamInvitationRepository invitations, PlayerDirectory players,
            EntityManager entityManager) {
        this.teams = teams;
        this.invitations = invitations;
        this.players = players;
        this.entityManager = entityManager;
    }

    @EventListener
    @Transactional
    public void onPlayerDeleting(PlayerDeleting event) {
        UUID playerId = event.playerId();
        List<Team> theirs = teams.findByMember(playerId);
        entityManager.flush();
        update("delete from team_invitation where player_id = :player or invited_by = :player", playerId);
        update("delete from team_member where player_id = :player", playerId);
        for (Team team : theirs) {
            if (!team.isCaptain(playerId)) {
                continue;
            }
            // A manager takes the armband first, the one who joined first; else the member who
            // joined first, if they have an account.
            Optional<UUID> next = team.getMembers().stream()
                    .filter(member -> !member.getPlayerId().equals(playerId)
                            && !players.isGuest(member.getPlayerId()))
                    .min(Comparator.comparing((TeamMember member) -> member.getRole() != TeamRole.MANAGER))
                    .map(TeamMember::getPlayerId);
            if (next.isPresent()) {
                entityManager.createNativeQuery(
                                "update team_member set role = :role where team_id = :team and player_id = :player")
                        .setParameter("role", TeamRole.CAPTAIN.name())
                        .setParameter("team", team.getId())
                        .setParameter("player", next.get())
                        .executeUpdate();
            } else {
                entityManager.createNativeQuery("delete from team where id = :team")
                        .setParameter("team", team.getId())
                        .executeUpdate();
            }
        }
        // Teams already loaded would still show the player: forget them.
        entityManager.clear();
    }

    private void update(String sql, UUID playerId) {
        entityManager.createNativeQuery(sql).setParameter("player", playerId).executeUpdate();
    }

    @Override
    public String name() {
        return "teams";
    }

    @Override
    public int order() {
        return 50;
    }

    @Override
    public Object export(UUID playerId) {
        List<TeamData> memberships = teams.findByMember(playerId).stream()
                .flatMap(team -> team.getMembers().stream()
                        .filter(member -> member.getPlayerId().equals(playerId))
                        .map(member -> new TeamData(team.handle(), team.getSportCode(), member.getRole(),
                                member.getJoinedAt())))
                .toList();
        List<InvitationData> pending = invitations.findByPlayerIdOrderByCreatedAtDesc(playerId).stream()
                .map(invitation -> new InvitationData(
                        teams.findById(invitation.getTeamId()).map(Team::handle).orElse(null),
                        invitation.getCreatedAt()))
                .toList();
        return new TeamsData(memberships, pending);
    }

    record TeamsData(List<TeamData> memberships, List<InvitationData> invitationsReceived) {
    }

    /** @param team {@code Les Bleus#X4K} */
    record TeamData(String team, String sportCode, TeamRole role, Instant joinedAt) {
    }

    record InvitationData(String team, Instant invitedAt) {
    }
}
