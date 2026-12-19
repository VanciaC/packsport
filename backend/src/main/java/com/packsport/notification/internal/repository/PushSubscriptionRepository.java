package com.packsport.notification.internal.repository;

import com.packsport.notification.internal.model.PushSubscription;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface PushSubscriptionRepository extends JpaRepository<PushSubscription, UUID> {

    Optional<PushSubscription> findByEndpoint(String endpoint);

    /** The player's devices, the most recently used first. */
    List<PushSubscription> findByPlayerIdOrderByLastUsedAtDesc(UUID playerId);

    /** #382: the players with at least one device: the only ones the periodic check looks at. */
    @Query("select distinct s.playerId from PushSubscription s")
    List<UUID> findPlayerIds();

    /** The devices a push just reached, in one statement, outside any transaction of the caller. */
    @Transactional
    @Modifying
    @Query("update PushSubscription s set s.lastUsedAt = :now where s.id in :ids")
    void markUsed(@Param("ids") Collection<UUID> ids, @Param("now") Instant now);
}
