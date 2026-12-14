package com.packsport.badge.internal.model;

import org.junit.jupiter.api.Test;

import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;

class BadgeTierTest {

    @Test
    void levelsGoBronzeSilverGoldPlatinum() {
        assertThat(BadgeTier.of(1, 4)).contains(BadgeTier.BRONZE);
        assertThat(BadgeTier.of(3, 3)).contains(BadgeTier.GOLD);
        assertThat(BadgeTier.of(4, 4)).contains(BadgeTier.PLATINUM);
    }

    @Test
    void aBadgeWithOneLevelOrNoLevelYetHasNoMetal() {
        assertThat(BadgeTier.of(1, 1)).isEqualTo(Optional.empty());
        assertThat(BadgeTier.of(0, 4)).isEmpty();
    }
}
