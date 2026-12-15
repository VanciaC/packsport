package com.packsport.badge.internal.service;

import com.packsport.badge.internal.repository.PlayerBadgeRepository.LevelCount;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

/** The share of players who own a badge (#316). */
class BadgeRarityTest {

    private static final List<LevelCount> COUNTS = List.of(new LevelCount("GOALS", 1, 30),
            new LevelCount("GOALS", 2, 12), new LevelCount("GOALS", 6, 1), new LevelCount("WINS", 1, 50));

    @Test
    void aLevelCountsThoseWhoWentHigher() {
        BadgeRarity.Shares shares = new BadgeRarity.Shares(200, COUNTS);
        assertThat(shares.of("GOALS", 1)).isEqualTo(21.5);
        assertThat(shares.of("GOALS", 2)).isEqualTo(6.5);
        assertThat(shares.of("GOALS", 6)).isEqualTo(0.5);
        assertThat(shares.of("IMMORTAL", 1)).isZero();
    }

    @Test
    void aBadgeSomeoneHasIsNeverShownAsNobodys() {
        assertThat(new BadgeRarity.Shares(100_000, COUNTS).of("GOALS", 6)).isEqualTo(0.1);
    }

    @Test
    void itSaysNothingWithTooFewPlayers() {
        assertThat(new BadgeRarity.Shares(BadgeRarity.MIN_PLAYERS - 1, COUNTS).of("GOALS", 1)).isNull();
        assertThat(new BadgeRarity.Shares(BadgeRarity.MIN_PLAYERS, COUNTS).of("GOALS", 1)).isNotNull();
    }
}
