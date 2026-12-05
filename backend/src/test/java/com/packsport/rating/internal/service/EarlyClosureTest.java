package com.packsport.rating.internal.service;

import com.packsport.sport.Side;
import org.junit.jupiter.api.Test;

import java.util.Map;
import java.util.Set;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

/** #244: rating closes early once every player who can rate has finished. */
class EarlyClosureTest {

    private static final UUID ALICE = UUID.randomUUID();
    private static final UUID BOB = UUID.randomUUID();
    private static final UUID CAROL = UUID.randomUUID();
    /** Side B, a guest: no account. */
    private static final UUID GUEST = UUID.randomUUID();

    private static final Map<UUID, Side> SIDES = Map.of(ALICE, Side.A, BOB, Side.A, CAROL, Side.B, GUEST, Side.B);
    private static final Set<UUID> RATERS = Set.of(ALICE, BOB, CAROL);
    private static final Set<UUID> RATEABLE = Set.of(ALICE, BOB, CAROL, GUEST);

    @Test
    void closesOnceEveryRaterDealtWithTheirTeammatesAndRatedTheirSide() {
        Map<UUID, Set<UUID>> handled = Map.of(ALICE, Set.of(BOB), BOB, Set.of(ALICE), CAROL, Set.of(GUEST));

        assertThat(EarlyClosure.everyoneFinished(SIDES, RATERS, RATEABLE, handled, RATERS)).isTrue();
    }

    @Test
    void waitsForATeammateLeftToRate() {
        Map<UUID, Set<UUID>> handled = Map.of(ALICE, Set.of(BOB), CAROL, Set.of(GUEST));

        assertThat(EarlyClosure.everyoneFinished(SIDES, RATERS, RATEABLE, handled, RATERS)).isFalse();
    }

    @Test
    void waitsForTheRatingOfOnesOwnSide() {
        Map<UUID, Set<UUID>> handled = Map.of(ALICE, Set.of(BOB), BOB, Set.of(ALICE), CAROL, Set.of(GUEST));

        assertThat(EarlyClosure.everyoneFinished(SIDES, RATERS, RATEABLE, handled, Set.of(ALICE, BOB))).isFalse();
    }

    @Test
    void neverWaitsForAGuestButAGuestIsStillATeammateToRate() {
        // The guest rates nobody; Carol, their teammate, has not dealt with them yet.
        Map<UUID, Set<UUID>> handled = Map.of(ALICE, Set.of(BOB), BOB, Set.of(ALICE), CAROL, Set.of());

        assertThat(EarlyClosure.everyoneFinished(SIDES, RATERS, RATEABLE, handled, RATERS)).isFalse();
    }

    @Test
    void theOpponentsAreOptional() {
        Map<UUID, Set<UUID>> handled = Map.of(ALICE, Set.of(BOB), BOB, Set.of(ALICE), CAROL, Set.of(GUEST));

        // Nobody rated anyone of the other side, and it still closes.
        assertThat(EarlyClosure.everyoneFinished(SIDES, RATERS, RATEABLE, handled, RATERS)).isTrue();
    }

    @Test
    void aDeletedPlayerIsNeitherWaitedForNorToRate() {
        // Bob deleted his account: he no longer rates, and Alice cannot rate him.
        Set<UUID> raters = Set.of(ALICE, CAROL);
        Set<UUID> rateable = Set.of(ALICE, CAROL, GUEST);
        Map<UUID, Set<UUID>> handled = Map.of(CAROL, Set.of(GUEST));

        assertThat(EarlyClosure.everyoneFinished(SIDES, raters, rateable, handled, raters)).isTrue();
    }

    @Test
    void aMatchWithoutRatersNeverClosesEarly() {
        assertThat(EarlyClosure.everyoneFinished(SIDES, Set.of(), RATEABLE, Map.of(), Set.of())).isFalse();
    }

    @Test
    void listsTheRatersWhoHaveNotFinished() {
        // Alice is done; Bob has not rated his side; Carol has not dealt with the guest.
        Map<UUID, Set<UUID>> handled = Map.of(ALICE, Set.of(BOB), BOB, Set.of(ALICE), CAROL, Set.of());

        assertThat(EarlyClosure.stillRating(SIDES, RATERS, RATEABLE, handled, Set.of(ALICE, CAROL)))
                .containsExactlyInAnyOrder(BOB, CAROL);
    }

    @Test
    void nobodyIsLeftOnceEveryoneFinished() {
        Map<UUID, Set<UUID>> handled = Map.of(ALICE, Set.of(BOB), BOB, Set.of(ALICE), CAROL, Set.of(GUEST));

        assertThat(EarlyClosure.stillRating(SIDES, RATERS, RATEABLE, handled, RATERS)).isEmpty();
    }
}
