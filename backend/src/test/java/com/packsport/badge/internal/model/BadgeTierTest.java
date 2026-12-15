package com.packsport.badge.internal.model;

import org.junit.jupiter.api.Test;

import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;

class BadgeTierTest {

    @Test
    void levelsGoFromBronzeToLegend() {
        assertThat(BadgeTier.of(1, 4)).contains(BadgeTier.BRONZE);
        assertThat(BadgeTier.of(3, 3)).contains(BadgeTier.GOLD);
        assertThat(BadgeTier.of(4, 6)).contains(BadgeTier.PLATINUM);
        assertThat(BadgeTier.of(6, 6)).contains(BadgeTier.LEGEND);
    }

    @Test
    void aBadgeWithOneLevelOrNoLevelYetHasNoMetal() {
        assertThat(BadgeTier.of(1, 1)).isEqualTo(Optional.empty());
        assertThat(BadgeTier.of(0, 4)).isEmpty();
    }

    @Test
    void mythicIsAboveLegendAndNoLevelLeadsToIt() {
        assertThat(BadgeTier.values()).endsWith(BadgeTier.LEGEND, BadgeTier.MYTHIC);
        assertThat(BadgeTier.of(7, 7)).contains(BadgeTier.LEGEND);
    }
}
