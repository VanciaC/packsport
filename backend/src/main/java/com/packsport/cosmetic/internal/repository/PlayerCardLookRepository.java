package com.packsport.cosmetic.internal.repository;

import com.packsport.cosmetic.internal.model.PlayerCardLook;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface PlayerCardLookRepository extends JpaRepository<PlayerCardLook, UUID> {

    Optional<PlayerCardLook> findByPlayerIdAndSportCode(UUID playerId, String sportCode);

    List<PlayerCardLook> findByPlayerIdInAndSportCode(Collection<UUID> playerIds, String sportCode);

    List<PlayerCardLook> findByPlayerId(UUID playerId);
}
