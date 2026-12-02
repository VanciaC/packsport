package com.packsport.match.internal.repository;

import com.packsport.match.internal.model.MatchInvitation;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;
import java.util.UUID;

public interface MatchInvitationRepository extends JpaRepository<MatchInvitation, MatchInvitation.Key> {

    List<MatchInvitation> findByMatchIdOrderByCreatedAt(UUID matchId);

    List<MatchInvitation> findByMatchIdIn(Collection<UUID> matchIds);

    List<MatchInvitation> findByPlayerIdOrderByCreatedAtDesc(UUID playerId);
}
