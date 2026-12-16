package com.packsport.badge.internal.repository;

import com.packsport.badge.internal.model.PlayerBadge;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.Collection;
import java.util.List;
import java.util.UUID;

public interface PlayerBadgeRepository extends JpaRepository<PlayerBadge, UUID> {

    List<PlayerBadge> findByPlayerIdAndSportCode(UUID playerId, String sportCode);

    List<PlayerBadge> findByPlayerIdInAndSportCode(Collection<UUID> playerIds, String sportCode);

    List<PlayerBadge> findByPlayerId(UUID playerId);

    /** How many players have at least one badge in the sport. */
    @Query("select count(distinct badge.playerId) from PlayerBadge badge where badge.sportCode = :sportCode")
    long countPlayers(String sportCode);

    /** How many players stand at each level of each badge in the sport. */
    @Query("""
            select new com.packsport.badge.internal.repository.PlayerBadgeRepository$LevelCount(
                badge.code, badge.level, count(badge))
            from PlayerBadge badge
            where badge.sportCode = :sportCode
            group by badge.code, badge.level
            """)
    List<LevelCount> countByLevel(String sportCode);

    record LevelCount(String code, int level, long players) {
    }
}
