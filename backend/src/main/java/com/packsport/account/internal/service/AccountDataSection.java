package com.packsport.account.internal.service;

import com.packsport.account.internal.model.Account;
import com.packsport.account.internal.model.Tip;
import com.packsport.account.internal.repository.AccountRepository;
import com.packsport.player.PersonalDataSection;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.Set;
import java.util.UUID;

/**
 * US-06: the account in the export: the email and its dates, the tips already seen (#371), never
 * the password hash.
 */
@Component
@Transactional(readOnly = true)
class AccountDataSection implements PersonalDataSection {

    private final AccountRepository accounts;

    AccountDataSection(AccountRepository accounts) {
        this.accounts = accounts;
    }

    @Override
    public String name() {
        return "account";
    }

    @Override
    public int order() {
        return 0;
    }

    @Override
    public Object export(UUID playerId) {
        return accounts.findByPlayerId(playerId).map(AccountData::of).orElse(null);
    }

    record AccountData(String email, Instant createdAt, Instant emailConfirmedAt, Set<Tip> seenTips) {

        static AccountData of(Account account) {
            return new AccountData(account.getEmail(), account.getCreatedAt(), account.getEmailVerifiedAt(),
                    account.getSeenTips());
        }
    }
}
