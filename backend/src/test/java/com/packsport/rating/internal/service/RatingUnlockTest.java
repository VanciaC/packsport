package com.packsport.rating.internal.service;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

/** RG-04: rate two players to see your own ratings, while the window is open. */
class RatingUnlockTest {

    private static final boolean OPEN = true;
    private static final boolean CLOSED = false;
    private static final boolean PLAYER = false;
    private static final boolean GUEST = true;

    @Test
    void twoPlayersToRateInAUsualMatch() {
        // Five-a-side: four teammates and five opponents to choose from.
        assertThat(RatingUnlock.required(9)).isEqualTo(2);
    }

    @Test
    void everyPlayerToRateWhenThereAreFewerThanTwo() {
        // One-a-side: the opponent is the only player to rate.
        assertThat(RatingUnlock.required(1)).isEqualTo(1);
        assertThat(RatingUnlock.required(0)).isEqualTo(0);
    }

    @Test
    void lockedUntilTwoPlayersAreRated() {
        assertThat(RatingUnlock.isUnlocked(OPEN, PLAYER, 0, 9)).isFalse();
        assertThat(RatingUnlock.isUnlocked(OPEN, PLAYER, 1, 9)).isFalse();
        assertThat(RatingUnlock.isUnlocked(OPEN, PLAYER, 2, 9)).isTrue();
        assertThat(RatingUnlock.isUnlocked(OPEN, PLAYER, 9, 9)).isTrue();
    }

    @Test
    void aSinglePlayerToRateUnlocksWithOneRating() {
        assertThat(RatingUnlock.isUnlocked(OPEN, PLAYER, 0, 1)).isFalse();
        assertThat(RatingUnlock.isUnlocked(OPEN, PLAYER, 1, 1)).isTrue();
    }

    @Test
    void everythingUnlocksWhenTheWindowCloses() {
        // A player who forgot to rate still gets the match on their card, only later.
        assertThat(RatingUnlock.isUnlocked(CLOSED, PLAYER, 0, 9)).isTrue();
    }

    @Test
    void aGuestIsNeverLocked() {
        // A guest has no account and cannot rate: waiting for their ratings would wait for ever.
        assertThat(RatingUnlock.isUnlocked(OPEN, GUEST, 0, 9)).isTrue();
    }
}
