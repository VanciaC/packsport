package com.packsport.match.internal.model;

import com.packsport.sport.Score;
import com.packsport.sport.InvalidStatsException;
import com.packsport.sport.Side;
import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.atomic.AtomicReference;
import java.util.function.BiConsumer;
import java.util.stream.Stream;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.assertj.core.api.Assertions.tuple;

class MatchTest {

    private static final Instant PLAYED_AT = Instant.parse("2026-11-26T19:00:00Z");
    private static final Instant AFTER = PLAYED_AT.plusSeconds(3600);
    private static final UUID CREATOR = UUID.randomUUID();
    private static final BiConsumer<Score, Map<Side, Map<String, Integer>>> ANY_TOTALS = (score, totals) -> {
    };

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
        Match match = new Match("FOOTBALL", PLAYED_AT, "   ", 1, 0, CREATOR,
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
        assertThatThrownBy(() -> new Match("FOOTBALL", null, null, 5, 0, CREATOR,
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
    void rejectsMissingCreator() {
        assertThatThrownBy(() -> new Match("FOOTBALL", PLAYED_AT, null, 1, 0, null,
                new Lineup(null, players(1)), new Lineup(null, players(1))))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("creator");
    }

    @Test
    void creatorManagesSidesWithoutReferent() {
        Match match = match(new Lineup(null, players(5)), new Lineup(null, players(5)));

        assertThat(match.manages(CREATOR, Side.A)).isTrue();
        assertThat(match.manages(CREATOR, Side.B)).isTrue();
        assertThat(match.referentId(Side.A)).isNull();
    }

    @Test
    void referentManagesTheirSideOnly() {
        List<UUID> sideB = players(5);
        Match match = match(new Lineup(null, players(5)), new Lineup(null, sideB, sideB.getFirst()));

        assertThat(match.manages(sideB.getFirst(), Side.B)).isTrue();
        assertThat(match.manages(CREATOR, Side.B)).isFalse();
        assertThat(match.manages(CREATOR, Side.A)).isTrue();
        assertThat(match.manages(sideB.getFirst(), Side.A)).isFalse();
    }

    @Test
    void rejectsReferentFromTheOtherSide() {
        List<UUID> sideA = players(5);

        assertThatThrownBy(() -> match(new Lineup(null, sideA), new Lineup(null, players(5), sideA.getFirst())))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("referent of side B must play on that side");
    }

    @Test
    void rejectsReferentWhoDoesNotPlay() {
        assertThatThrownBy(() -> match(new Lineup(null, players(5), UUID.randomUUID()), new Lineup(null, players(5))))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("referent of side A");
    }

    @Test
    void creatorEntersTheScore() {
        Match match = match(new Lineup(null, players(5)), new Lineup(null, players(5)));

        match.recordScore(Score.of(4, 2), CREATOR, AFTER);

        assertThat(match.score()).contains(Score.of(4, 2));
        assertThat(match.getScoreEnteredBy()).isEqualTo(CREATOR);
        assertThat(match.getScoreEnteredAt()).isEqualTo(AFTER);
    }

    @Test
    void referentEntersTheScore() {
        List<UUID> sideB = players(5);
        Match match = match(new Lineup(null, players(5)), new Lineup(null, sideB, sideB.getFirst()));

        match.recordScore(Score.of(1, 3), sideB.getFirst(), AFTER);

        assertThat(match.getScoreEnteredBy()).isEqualTo(sideB.getFirst());
    }

    @Test
    void aNewScoreReplacesThePreviousOne() {
        List<UUID> sideA = players(5);
        Match match = match(new Lineup(null, sideA, sideA.getFirst()), new Lineup(null, players(5)));

        match.recordScore(Score.of(4, 2), CREATOR, AFTER);
        match.recordScore(Score.of(4, 3), sideA.getFirst(), AFTER.plusSeconds(3600));

        assertThat(match.score()).contains(Score.of(4, 3));
        assertThat(match.getScoreEnteredBy()).isEqualTo(sideA.getFirst());
    }

    @Test
    void playerWhoManagesNoSideCannotEnterTheScore() {
        List<UUID> sideA = players(5);
        Match match = match(new Lineup(null, sideA), new Lineup(null, players(5)));

        assertThatThrownBy(() -> match.recordScore(Score.of(1, 0), sideA.get(1), AFTER))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("Only a side referent");
        assertThat(match.score()).isEmpty();
    }

    @Test
    void creatorCannotEnterTheScoreWhenBothSidesHaveAReferent() {
        List<UUID> sideA = players(5);
        List<UUID> sideB = players(5);
        Match match = match(new Lineup(null, sideA, sideA.getFirst()), new Lineup(null, sideB, sideB.getFirst()));

        assertThatThrownBy(() -> match.recordScore(Score.of(1, 0), CREATOR, AFTER))
                .isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void rejectsScoreBeforeTheMatchIsPlayed() {
        Match match = match(new Lineup(null, players(5)), new Lineup(null, players(5)));

        assertThatThrownBy(() -> match.recordScore(Score.of(1, 0), CREATOR, PLAYED_AT.minusSeconds(60)))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("before the match is played");
    }

    @Test
    void managerEntersAPlayersStats() {
        List<UUID> sideA = players(5);
        Match match = scoredMatch(sideA, players(5));

        match.recordPlayerStats(sideA.getFirst(), Map.of("GOALS", 2, "ASSISTS", 1), CREATOR, AFTER, ANY_TOTALS);

        assertThat(match.getStats())
                .extracting(PlayerStat::getStatCode, PlayerStat::getValue, PlayerStat::getEnteredBy)
                .containsExactlyInAnyOrder(
                        tuple("GOALS", 2, CREATOR),
                        tuple("ASSISTS", 1, CREATOR));
    }

    @Test
    void newStatsReplaceThePreviousOnesOfThatPlayerOnly() {
        List<UUID> sideA = players(5);
        Match match = scoredMatch(sideA, players(5));
        match.recordPlayerStats(sideA.get(0), Map.of("GOALS", 2, "ASSISTS", 1), CREATOR, AFTER, ANY_TOTALS);
        match.recordPlayerStats(sideA.get(1), Map.of("GOALS", 1), CREATOR, AFTER, ANY_TOTALS);

        // ASSISTS left out: removed.
        match.recordPlayerStats(sideA.get(0), Map.of("GOALS", 3), CREATOR, AFTER, ANY_TOTALS);

        assertThat(match.statTotals()).isEqualTo(Map.of(Side.A, Map.of("GOALS", 4)));
    }

    @Test
    void totalsAreSummedPerSide() {
        List<UUID> sideA = players(5);
        List<UUID> sideB = players(5);
        Match match = scoredMatch(sideA, sideB);
        match.recordPlayerStats(sideA.get(0), Map.of("GOALS", 2, "ASSISTS", 1), CREATOR, AFTER, ANY_TOTALS);
        match.recordPlayerStats(sideA.get(1), Map.of("GOALS", 1, "ASSISTS", 1), CREATOR, AFTER, ANY_TOTALS);
        match.recordPlayerStats(sideB.get(0), Map.of("GOALS", 2), CREATOR, AFTER, ANY_TOTALS);

        assertThat(match.statTotals()).isEqualTo(Map.of(
                Side.A, Map.of("GOALS", 3, "ASSISTS", 2),
                Side.B, Map.of("GOALS", 2)));
    }

    @Test
    void sportRuleSeesTheTotalsWithTheNewStats() {
        List<UUID> sideA = players(5);
        Match match = scoredMatch(sideA, players(5));
        match.recordPlayerStats(sideA.get(0), Map.of("GOALS", 2), CREATOR, AFTER, ANY_TOTALS);
        AtomicReference<Map<Side, Map<String, Integer>>> seen = new AtomicReference<>();

        match.recordPlayerStats(sideA.get(0), Map.of("GOALS", 3), CREATOR, AFTER, (score, totals) -> seen.set(totals));

        // 3, not 2 + 3: the player's previous goals are replaced.
        assertThat(seen.get()).isEqualTo(Map.of(Side.A, Map.of("GOALS", 3)));
    }

    @Test
    void statsRefusedByTheSportRuleAreNotRecorded() {
        List<UUID> sideA = players(5);
        Match match = scoredMatch(sideA, players(5));

        assertThatThrownBy(() -> match.recordPlayerStats(sideA.getFirst(), Map.of("GOALS", 9), CREATOR, AFTER,
                (score, totals) -> {
                    throw new InvalidStatsException("too many goals");
                }))
                .isInstanceOf(InvalidStatsException.class);
        assertThat(match.getStats()).isEmpty();
    }

    @Test
    void referentOfTheOtherSideCannotEnterStats() {
        List<UUID> sideA = players(5);
        List<UUID> sideB = players(5);
        Match match = match(new Lineup(null, sideA), new Lineup(null, sideB, sideB.getFirst()));
        match.recordScore(Score.of(1, 0), CREATOR, AFTER);

        assertThatThrownBy(() -> match.recordPlayerStats(sideA.getFirst(), Map.of("GOALS", 1), sideB.getFirst(), AFTER,
                ANY_TOTALS))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("Only the referent of side A");
    }

    @Test
    void creatorCannotEnterStatsOfASideWithAReferent() {
        List<UUID> sideB = players(5);
        Match match = match(new Lineup(null, players(5)), new Lineup(null, sideB, sideB.getFirst()));
        match.recordScore(Score.of(1, 0), CREATOR, AFTER);

        assertThatThrownBy(() -> match.recordPlayerStats(sideB.get(1), Map.of("GOALS", 0), CREATOR, AFTER, ANY_TOTALS))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("Only the referent of side B");
    }

    @Test
    void playerCannotEnterTheirOwnStatsWithoutManagingTheSide() {
        List<UUID> sideA = players(5);
        Match match = scoredMatch(sideA, players(5));

        assertThatThrownBy(() -> match.recordPlayerStats(sideA.get(1), Map.of("GOALS", 1), sideA.get(1), AFTER,
                ANY_TOTALS))
                .isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void statsNeedTheScoreFirst() {
        List<UUID> sideA = players(5);
        Match match = match(new Lineup(null, sideA), new Lineup(null, players(5)));

        assertThatThrownBy(() -> match.recordPlayerStats(sideA.getFirst(), Map.of("GOALS", 1), CREATOR, AFTER,
                ANY_TOTALS))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("Enter the score before");
    }

    @Test
    void rejectsStatsOfAPlayerWhoDidNotAttend() {
        Match match = scoredMatch(players(5), players(5));

        assertThatThrownBy(() -> match.recordPlayerStats(UUID.randomUUID(), Map.of("GOALS", 1), CREATOR, AFTER,
                ANY_TOTALS))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("did not attend");
    }

    @Test
    void rejectsNegativeStats() {
        List<UUID> sideA = players(5);
        Match match = scoredMatch(sideA, players(5));

        assertThatThrownBy(() -> match.recordPlayerStats(sideA.getFirst(), Map.of("GOALS", -1), CREATOR, AFTER,
                ANY_TOTALS))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("zero or more");
        assertThat(match.getStats()).isEmpty();
    }

    /** A 5v5 match managed by the creator, with a 3-1 score. */
    private static Match scoredMatch(List<UUID> sideA, List<UUID> sideB) {
        Match match = match(new Lineup(null, sideA), new Lineup(null, sideB));
        match.recordScore(Score.of(3, 1), CREATOR, AFTER);
        return match;
    }

    @Test
    void aMatchToComeMayMissPlayersUntilTheScore() {
        // A challenge accepted (US-53): the teams complete their sides until kickoff.
        Instant kickoff = Instant.now().plusSeconds(3600);
        UUID teamA = UUID.randomUUID();
        Match match = new Match("FOOTBALL", kickoff, null, 5, 0, CREATOR,
                new Lineup("Les Bleus", players(3), null, teamA), new Lineup(null, players(5)));

        assertThat(match.playerIds(Side.A)).hasSize(3);
        assertThat(match.teamId(Side.A)).isEqualTo(teamA);
        assertThat(match.teamId(Side.B)).isNull();
        assertThatThrownBy(() -> match.recordScore(Score.of(1, 0), CREATOR, kickoff.plusSeconds(3600)))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("Side A has 3 players, at least 5 needed before the score");
    }

    @Test
    void aPlayerWhoWontComeIsTakenOutBeforeKickoff() {
        Instant kickoff = Instant.now().plusSeconds(3600);
        List<UUID> sideA = players(5);
        Match match = new Match("FOOTBALL", kickoff, null, 5, 0, CREATOR,
                new Lineup(null, sideA), new Lineup(null, players(5)));

        assertThat(match.removePlayer(sideA.get(2), Instant.now())).isEqualTo(Side.A);

        assertThat(match.playerIds(Side.A)).hasSize(4).doesNotContain(sideA.get(2));
        assertThatThrownBy(() -> match.removePlayer(sideA.get(2), Instant.now()))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("not in the match");
    }

    @Test
    void theReferentStaysAndNothingChangesAfterKickoff() {
        Instant kickoff = Instant.now().plusSeconds(3600);
        List<UUID> sideA = players(5);
        Match match = new Match("FOOTBALL", kickoff, null, 5, 0, CREATOR,
                new Lineup(null, sideA, sideA.getFirst()), new Lineup(null, players(5)));

        assertThatThrownBy(() -> match.removePlayer(sideA.getFirst(), Instant.now()))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("referent");
        assertThatThrownBy(() -> match.removePlayer(sideA.get(1), kickoff.plusSeconds(1)))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("already played");
        assertThat(match.playerIds(Side.A)).hasSize(5);
    }

    @Test
    void aMatchAlreadyPlayedNeedsFullSides() {
        assertThatThrownBy(() -> new Match("FOOTBALL", PLAYED_AT, null, 5, 0, CREATOR,
                new Lineup(null, players(3)), new Lineup(null, players(5))))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("at least 5 needed");
    }

    private static Match match(Lineup sideA, Lineup sideB) {
        return match(5, 0, sideA, sideB);
    }

    private static Match match(int playersPerSide, int maxSubstitutes, Lineup sideA, Lineup sideB) {
        return new Match("FOOTBALL", PLAYED_AT, "Le Five Paris 13", playersPerSide, maxSubstitutes, CREATOR,
                sideA, sideB);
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
