package com.packsport.badge.internal.model;

import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class PlayerBadgeTest {

    private static final Instant T0 = Instant.parse("2026-12-01T10:00:00Z");
    private static final Instant T1 = Instant.parse("2026-12-10T10:00:00Z");

    @Test
    void aLevelUpIsNewsAgain() {
        PlayerBadge badge = new PlayerBadge(UUID.randomUUID(), "FOOTBALL", "MATCHES", 1, T0);
        assertThat(badge.isNew()).isTrue();
        badge.markSeen(T0);
        assertThat(badge.isNew()).isFalse();

        badge.reach(2, T1);

        assertThat(badge.isNew()).isTrue();
        assertThat(badge.getUnlockedAt()).isEqualTo(T1);
    }

    @Test
    void aLevelDownIsNotNews() {
        PlayerBadge badge = new PlayerBadge(UUID.randomUUID(), "FOOTBALL", "MATCHES", 2, T0);
        badge.markSeen(T0);

        badge.reach(1, T1);

        assertThat(badge.getLevel()).isEqualTo(1);
        assertThat(badge.isNew()).isFalse();
        assertThat(badge.getUnlockedAt()).isEqualTo(T0);
    }

    @Test
    void thereIsNoLevelZero() {
        assertThatThrownBy(() -> new PlayerBadge(UUID.randomUUID(), "FOOTBALL", "MATCHES", 0, T0))
                .isInstanceOf(IllegalArgumentException.class);
    }
}
