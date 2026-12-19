package com.packsport.notification.internal.model;

import org.junit.jupiter.api.Test;

import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

class PushPreferencesTest {

    @Test
    void everyCategoryIsOnUntilThePlayerTurnsItOff() {
        PushPreferences preferences = PushPreferences.allOn(UUID.randomUUID());

        assertThat(preferences.asMap()).containsOnlyKeys(PushCategory.values()).doesNotContainValue(false);

        preferences.set(PushCategory.RATINGS, false);

        assertThat(preferences.wants(PushCategory.RATINGS)).isFalse();
        assertThat(preferences.wants(PushCategory.MATCHES)).isTrue();
    }
}
