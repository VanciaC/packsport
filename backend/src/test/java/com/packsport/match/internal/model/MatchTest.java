package com.packsport.match.internal.model;

import com.packsport.sport.Score;
import com.packsport.sport.Side;
import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.stream.Stream;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class MatchTest {

    private static final Instant PLAYED_AT = Instant.parse("2026-11-26T19:00:00Z");

    @Test
    void createsMatchWithBothSides() {
        List<UUID> sideA = players(5);
        List<UUID> sideB = players(5);

        Match match = match(5, 2, new Lineup(null, sideA), new Lineup(null, sideB));

        assertThat(match.playerIds(Side.A)).containsExactlyInAnyOrderElementsOf(sideA);
        assertThat(match.playerIds(Side.B)).containsExactlyInAnyOrderElementsOf(sideB);
        assertThat(match.maxPlayersPerSide()).isEqualTo(7);
    }

    @Test
    void sidesWithoutNameUseTheDefaultName() {
        Match match = match(5, 0, new Lineup("  ", players(5)), new Lineup(null, players(5)));

        assertThat(match.sideName(Side.A)).isNull();
        assertThat(match.sideName(Side.B)).isNull();
    }

    @Test
    void sideNamesAreTrimmed() {
        Match match = match(5, 0, new Lineup("  Les Bleus ", players(5)), new Lineup("Les Rouges", players(5)));

        assertThat(match.sideName(Side.A)).isEqualTo("Les Bleus");
        assertThat(match.sideName(Side.B)).isEqualTo("Les Rouges");
    }

    @Test
    void rejectsSameNameOnBothSides() {
        assertThatThrownBy(() -> match(5, 0, new Lineup("Bleus", players(5)), new Lineup("bleus", players(5))))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("same name");
    }

    @Test
    void rejectsTooLongSideName() {
        String name = "x".repeat(Match.SIDE_NAME_MAX_LENGTH + 1);

        assertThatThrownBy(() -> match(5, 0, new Lineup(name, players(5)), new Lineup(null, players(5))))
                .isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void rejectsSideShorterThanTheFormat() {
        assertThatThrownBy(() -> match(5, 0, new Lineup(null, players(5)), new Lineup(null, players(4))))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("Side B has 4 players, at least 5 needed");
    }

    @Test
    void minimumFollowsTheFormatOfTheMatch() {
        assertThatThrownBy(() -> match(7, 0, new Lineup(null, players(6)), new Lineup(null, players(7))))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("at least 7 needed");
    }

    @Test
    void rejectsEmptySide() {
        assertThatThrownBy(() -> match(5, 0, new Lineup(null, players(5)), new Lineup(null, List.of())))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("Side B has 0 players");
    }

    @Test
    void acceptsStartersPlusAllSubstitutes() {
        Match match = match(5, 3, new Lineup(null, players(8)), new Lineup(null, players(5)));

        assertThat(match.playerIds(Side.A)).hasSize(8);
    }

    @Test
    void rejectsMoreThanStartersPlusSubstitutes() {
        assertThatThrownBy(() -> match(5, 3, new Lineup(null, players(9)), new Lineup(null, players(5))))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("at most 8 allowed");
    }

    @Test
    void withoutSubstitutesTheFormatIsTheLimit() {
        assertThatThrownBy(() -> match(5, 0, new Lineup(null, players(6)), new Lineup(null, players(5))))
                .isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void rejectsPlayerOnBothSides() {
        UUID both = UUID.randomUUID();
        List<UUID> sideA = withPlayer(players(4), both);
        List<UUID> sideB = withPlayer(players(4), both);

        assertThatThrownBy(() -> match(5, 0, new Lineup(null, sideA), new Lineup(null, sideB)))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("more than once");
    }

    @Test
    void rejectsPlayerTwiceOnTheSameSide() {
        UUID twice = UUID.randomUUID();

        assertThatThrownBy(() -> match(2, 0, new Lineup(null, List.of(twice, twice)), new Lineup(null, players(2))))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("more than once");
    }

    @Test
    void blankLocationIsNotSet() {
        Match match = new Match("FOOTBALL", PLAYED_AT, "   ", 1, 0,
                new Lineup(null, players(1)), new Lineup(null, players(1)));

        assertThat(match.getLocation()).isNull();
    }

    @Test
    void rejectsInvalidFormat() {
        assertThatThrownBy(() -> match(0, 0, new Lineup(null, players(1)), new Lineup(null, players(1))))
                .isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> match(5, -1, new Lineup(null, players(1)), new Lineup(null, players(1))))
                .isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void rejectsMissingDate() {
        assertThatThrownBy(() -> new Match("FOOTBALL", null, null, 5, 0,
                new Lineup(null, players(1)), new Lineup(null, players(1))))
                .isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void hasNoScoreUntilSomebodyEntersIt() {
        Match match = match(5, 0, new Lineup(null, players(5)), new Lineup(null, players(5)));

        assertThat(match.score()).isEmpty();
        assertThat(match.getScoreEnteredBy()).isNull();
    }

    @Test
    void recordsTheScoreEnteredByAnAttendingPlayer() {
        List<UUID> sideB = players(5);
        Match match = match(5, 0, new Lineup(null, players(5)), new Lineup(null, sideB));
        Instant now = PLAYED_AT.plusSeconds(3600);

        match.recordScore(Score.of(4, 2), sideB.getFirst(), now);

        assertThat(match.score()).contains(Score.of(4, 2));
        assertThat(match.getScoreEnteredBy()).isEqualTo(sideB.getFirst());
        assertThat(match.getScoreEnteredAt()).isEqualTo(now);
    }

    @Test
    void aNewScoreReplacesThePreviousOne() {
        List<UUID> sideA = players(5);
        Match match = match(5, 0, new Lineup(null, sideA), new Lineup(null, players(5)));

        match.recordScore(Score.of(4, 2), sideA.getFirst(), PLAYED_AT.plusSeconds(3600));
        match.recordScore(Score.of(4, 3), sideA.get(1), PLAYED_AT.plusSeconds(7200));

        assertThat(match.score()).contains(Score.of(4, 3));
        assertThat(match.getScoreEnteredBy()).isEqualTo(sideA.get(1));
    }

    @Test
    void rejectsScoreFromSomebodyWhoDidNotAttend() {
        Match match = match(5, 0, new Lineup(null, players(5)), new Lineup(null, players(5)));

        assertThatThrownBy(() -> match.recordScore(Score.of(1, 0), UUID.randomUUID(), PLAYED_AT.plusSeconds(3600)))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("did not attend");
        assertThat(match.score()).isEmpty();
    }

    @Test
    void rejectsScoreBeforeTheMatchIsPlayed() {
        List<UUID> sideA = players(5);
        Match match = match(5, 0, new Lineup(null, sideA), new Lineup(null, players(5)));

        assertThatThrownBy(() -> match.recordScore(Score.of(1, 0), sideA.getFirst(), PLAYED_AT.minusSeconds(60)))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("before the match is played");
    }

    private static Match match(int playersPerSide, int maxSubstitutes, Lineup sideA, Lineup sideB) {
        return new Match("FOOTBALL", PLAYED_AT, "Le Five Paris 13", playersPerSide, maxSubstitutes, sideA, sideB);
    }

    private static List<UUID> players(int count) {
        return Stream.generate(UUID::randomUUID).limit(count).toList();
    }

    private static List<UUID> withPlayer(List<UUID> players, UUID extra) {
        List<UUID> result = new ArrayList<>(players);
        result.add(extra);
        return result;
    }
}
