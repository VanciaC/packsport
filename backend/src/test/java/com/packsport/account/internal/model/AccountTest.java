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
}
