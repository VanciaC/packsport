package com.packsport.friend.internal.model;

import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatIllegalArgumentException;

class FriendshipTest {

    private final UUID alice = UUID.randomUUID();
    private final UUID bob = UUID.randomUUID();

    @Test
    void isPendingUntilTheOtherOneAccepts() {
        Friendship friendship = new Friendship(alice, bob, Instant.now());
        assertThat(friendship.isAccepted()).isFalse();

        friendship.accept(bob, Instant.now());

        assertThat(friendship.isAccepted()).isTrue();
        assertThat(friendship.other(alice)).isEqualTo(bob);
        assertThat(friendship.other(bob)).isEqualTo(alice);
    }

    @Test
    void onlyTheOneAskedCanAccept() {
        Friendship friendship = new Friendship(alice, bob, Instant.now());

        assertThatIllegalArgumentException().isThrownBy(() -> friendship.accept(alice, Instant.now()));
    }

    @Test
    void nobodyIsTheirOwnFriend() {
        assertThatIllegalArgumentException().isThrownBy(() -> new Friendship(alice, alice, Instant.now()));
    }
}
