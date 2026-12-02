package com.packsport.team.internal.repository;

import com.packsport.team.internal.model.TeamInvitation;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface TeamInvitationRepository extends JpaRepository<TeamInvitation, TeamInvitation.Key> {

    List<TeamInvitation> findByPlayerIdOrderByCreatedAtDesc(UUID playerId);

    List<TeamInvitation> findByTeamIdOrderByCreatedAt(UUID teamId);
}
