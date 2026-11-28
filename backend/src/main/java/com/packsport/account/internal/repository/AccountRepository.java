package com.packsport.account.internal.repository;

import com.packsport.account.internal.model.Account;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;
import java.util.UUID;

public interface AccountRepository extends JpaRepository<Account, UUID> {

    /** Emails are stored normalized (trimmed, lower case): pass a normalized email. */
    Optional<Account> findByEmail(String email);

    boolean existsByEmail(String email);

    Optional<Account> findByPlayerId(UUID playerId);
}
