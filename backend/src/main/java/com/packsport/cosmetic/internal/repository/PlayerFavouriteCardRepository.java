package com.packsport.cosmetic.internal.repository;

import com.packsport.cosmetic.internal.model.PlayerFavouriteCard;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface PlayerFavouriteCardRepository extends JpaRepository<PlayerFavouriteCard, UUID> {

    List<PlayerFavouriteCard> findByPlayerIdAndSportCodeOrderByCreatedAtDesc(UUID playerId, String sportCode);

    Optional<PlayerFavouriteCard> findByIdAndPlayerId(UUID id, UUID playerId);

    List<PlayerFavouriteCard> findByPlayerId(UUID playerId);
}
