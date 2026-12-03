package com.packsport.player.internal.repository;

import com.packsport.player.internal.model.GuestClaim;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;
import java.util.UUID;

/** Keyed by the guest: one link per guest at most. */
public interface GuestClaimRepository extends JpaRepository<GuestClaim, UUID> {

    Optional<GuestClaim> findByTokenHash(String tokenHash);

    /** US-06: the links a deleted player had made for guests stop working. */
    void deleteByCreatedBy(UUID createdBy);
}
