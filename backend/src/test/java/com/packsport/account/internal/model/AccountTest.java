package com.packsport.account.internal.model;

import org.junit.jupiter.api.Test;

import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatIllegalArgumentException;

class AccountTest {

    @Test
    void emailIsTrimmedAndLowerCased() {
        Account account = new Account(UUID.randomUUID(), "  Zizou@Example.COM ", "hash");

        assertThat(account.getEmail()).isEqualTo("zizou@example.com");
    }

    @Test
    void emailIsRequired() {
        assertThatIllegalArgumentException().isThrownBy(() -> new Account(UUID.randomUUID(), " ", "hash"));
    }

    @Test
    void remembersEachTipOnce() {
        Account account = new Account(UUID.randomUUID(), "zizou@example.com", "hash");

        account.markTipSeen(Tip.RATE);
        account.markTipSeen(Tip.WELCOME);
        account.markTipSeen(Tip.RATE);

        assertThat(account.getSeenTips()).containsExactly(Tip.WELCOME, Tip.RATE);
    }

    @Test
    void aNewAccountHasSeenNoTip() {
        assertThat(new Account(UUID.randomUUID(), "zizou@example.com", "hash").getSeenTips()).isEmpty();
    }
}
