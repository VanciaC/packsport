package com.packsport.cosmetic.internal.repository;

import com.packsport.cosmetic.internal.model.PlayerCardReward;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface PlayerCardRewardRepository extends JpaRepository<PlayerCardReward, UUID> {

    List<PlayerCardReward> findByPlayerIdAndSportCode(UUID playerId, String sportCode);

    List<PlayerCardReward> findByPlayerId(UUID playerId);
}
