package com.packsport.cosmetic.internal.repository;

import com.packsport.cosmetic.internal.model.PlayerLikedPiece;
import com.packsport.cosmetic.internal.model.RewardKind;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface PlayerLikedPieceRepository extends JpaRepository<PlayerLikedPiece, UUID> {

    List<PlayerLikedPiece> findByPlayerIdAndSportCodeOrderByLikedAtDesc(UUID playerId, String sportCode);

    Optional<PlayerLikedPiece> findByPlayerIdAndSportCodeAndKindAndCode(UUID playerId, String sportCode,
            RewardKind kind, String code);

    List<PlayerLikedPiece> findByPlayerId(UUID playerId);
}
