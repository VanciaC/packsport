package com.packsport.account.internal.repository;

import com.packsport.account.internal.model.AccountToken;
import com.packsport.account.internal.model.TokenPurpose;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface AccountTokenRepository extends JpaRepository<AccountToken, UUID> {

    Optional<AccountToken> findByTokenHash(String tokenHash);

    /** Emails of one kind sent to an account since a given moment, to limit them. */
    long countByAccountIdAndPurposeAndCreatedAtAfter(UUID accountId, TokenPurpose purpose, Instant since);

    List<AccountToken> findByAccountIdAndPurposeAndUsedAtIsNull(UUID accountId, TokenPurpose purpose);
}
