package com.packsport.match.internal.model;

import org.junit.jupiter.api.Test;

import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import java.util.stream.Stream;

import static org.assertj.core.api.Assertions.assertThat;

/** A player put in a match by someone else is told, until they open it. */
class MatchAdditionTest {

    private static final UUID CREATOR = UUID.randomUUID();
    private static final List<UUID> SIDE_A = Stream.concat(Stream.of(CREATOR), players(4)).toList();
    private static final List<UUID> SIDE_B = players(5).toList();

    private final Instant now = Instant.now();

    @Test
    void theOneWhoAddedAndWhoIsNotInTheMatchAreSkipped() {
        Match match = played();
        UUID lea = SIDE_A.get(1);
        UUID stranger = UUID.randomUUID();

        List<UUID> noted = match.noteAdded(List.of(CREATOR, lea, lea, SIDE_B.get(0), stranger), CREATOR, now);

        assertThat(noted).containsExactly(lea, SIDE_B.get(0));
        assertThat(match.additionOf(lea)).hasValueSatisfying(addition -> {
            assertThat(addition.getAddedBy()).isEqualTo(CREATOR);
            assertThat(addition.getAddedAt()).isEqualTo(now);
        });
        assertThat(match.additionOf(CREATOR)).isEmpty();
        assertThat(match.noteAdded(List.of(lea), CREATOR, now)).as("noted once").isEmpty();
    }

    @Test
    void openingTheMatchMakesItNoLongerNews() {
        Match match = played();
        UUID lea = SIDE_A.get(1);
        match.noteAdded(List.of(lea, SIDE_A.get(2)), CREATOR, now);

        match.seeAddition(lea);

        assertThat(match.additionOf(lea)).isEmpty();
        assertThat(match.additionOf(SIDE_A.get(2))).as("the others still see it").isPresent();
    }

    @Test
    void leavingTheMatchTakesTheNewsAway() {
        Match played = played();
        UUID lea = SIDE_A.get(1);
        played.noteAdded(List.of(lea), CREATOR, now);
        played.withdraw(lea, now);
        assertThat(played.additionOf(lea)).isEmpty();

        Match upcoming = new Match("FOOTBALL", now.plus(Duration.ofDays(2)), null, 5, 0, CREATOR,
                new Lineup(null, SIDE_A), new Lineup(null, SIDE_B));
        UUID hugo = SIDE_B.get(1);
        upcoming.noteAdded(List.of(hugo), CREATOR, now);
        upcoming.removePlayer(hugo, now);
        assertThat(upcoming.additionOf(hugo)).isEmpty();
    }

    private Match played() {
        return new Match("FOOTBALL", now.minus(Duration.ofHours(2)), null, 5, 0, CREATOR,
                new Lineup(null, SIDE_A), new Lineup(null, SIDE_B));
    }

    private static Stream<UUID> players(int count) {
        return Stream.generate(UUID::randomUUID).limit(count);
    }
}
