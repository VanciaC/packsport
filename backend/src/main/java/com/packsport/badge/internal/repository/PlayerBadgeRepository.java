package com.packsport.badge.internal.repository;

import com.packsport.badge.internal.model.PlayerBadge;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface PlayerBadgeRepository extends JpaRepository<PlayerBadge, UUID> {

    List<PlayerBadge> findByPlayerIdAndSportCode(UUID playerId, String sportCode);

    List<PlayerBadge> findByPlayerId(UUID playerId);
}
