package com.packsport.account.internal.repository;

import com.packsport.account.internal.model.RefreshToken;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface RefreshTokenRepository extends JpaRepository<RefreshToken, UUID> {

    Optional<RefreshToken> findByTokenHash(String tokenHash);

    List<RefreshToken> findBySessionId(UUID sessionId);

    /** Tokens still usable on all of an account's devices. */
    List<RefreshToken> findByAccountIdAndRevokedAtIsNull(UUID accountId);
}
