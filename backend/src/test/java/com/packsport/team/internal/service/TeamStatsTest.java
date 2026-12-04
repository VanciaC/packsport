package com.packsport.team.internal.service;

import com.packsport.match.MatchResult;
import com.packsport.match.TeamMatchResult;
import com.packsport.sport.Side;
import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

class TeamStatsTest {

    private static final UUID HUGO = UUID.fromString("00000000-0000-0000-0000-000000000001");
    private static final UUID LEA = UUID.fromString("00000000-0000-0000-0000-000000000002");
    private static final UUID NINA = UUID.fromString("00000000-0000-0000-0000-000000000003");
    private static final UUID OPPONENT = UUID.fromString("00000000-0000-0000-0000-000000000009");

    @Test
    void addsUpTheRecordAndTheGoals() {
        TeamStats stats = TeamStats.of(List.of(
                match(3, 1, Map.of(HUGO, 2, LEA, 1)),
                match(2, 2, Map.of(HUGO, 2)),
                match(0, 4, Map.of())), Map.of());

        assertThat(stats.wins()).isEqualTo(1);
        assertThat(stats.draws()).isEqualTo(1);
        assertThat(stats.losses()).isEqualTo(1);
        assertThat(stats.goalsFor()).isEqualTo(5);
        assertThat(stats.goalsAgainst()).isEqualTo(7);
    }

    @Test
    void theFormAndTheRecentMatchesKeepTheLatestFive() {
        List<TeamMatchResult> seven = new ArrayList<>();
        for (int i = 0; i < 7; i++) {
            seven.add(match(i % 2 == 0 ? 2 : 0, 1, Map.of()));
        }

        TeamStats stats = TeamStats.of(seven, Map.of());

        assertThat(stats.form()).containsExactly(
                MatchResult.WIN, MatchResult.LOSS, MatchResult.WIN, MatchResult.LOSS, MatchResult.WIN);
        assertThat(stats.recent()).hasSize(TeamStats.RECENT).first().isEqualTo(seven.getFirst());
        assertThat(stats.wins() + stats.losses()).isEqualTo(7);
    }

    @Test
    void topScorersMostGoalsFirstAtMostThree() {
        UUID fourth = UUID.fromString("00000000-0000-0000-0000-000000000004");
        TeamStats stats = TeamStats.of(List.of(
                match(4, 0, Map.of(HUGO, 1, LEA, 3)),
                match(5, 0, Map.of(HUGO, 1, NINA, 2, fourth, 1))), Map.of());

        assertThat(stats.topScorers()).containsExactly(
                new TeamStats.Leader(LEA, 3), new TeamStats.Leader(HUGO, 2), new TeamStats.Leader(NINA, 2));
    }

    @Test
    void onlyTheTeamsOwnMenOfTheMatchCountTiesIncluded() {
        TeamMatchResult first = match(1, 0, Map.of());
        TeamMatchResult second = match(0, 1, Map.of());

        TeamStats stats = TeamStats.of(List.of(first, second), Map.of(
                first.matchId(), List.of(HUGO, LEA),
                second.matchId(), List.of(OPPONENT)));

        assertThat(stats.menOfTheMatch()).containsExactly(
                new TeamStats.Leader(HUGO, 1), new TeamStats.Leader(LEA, 1));
    }

    @Test
    void aTeamWithoutMatchesHasEmptyStats() {
        TeamStats stats = TeamStats.of(List.of(), Map.of());

        assertThat(stats.wins() + stats.draws() + stats.losses()).isZero();
        assertThat(stats.form()).isEmpty();
        assertThat(stats.topScorers()).isEmpty();
        assertThat(stats.menOfTheMatch()).isEmpty();
    }

    private static TeamMatchResult match(int goalsFor, int goalsAgainst, Map<UUID, Integer> goals) {
        MatchResult result = goalsFor > goalsAgainst ? MatchResult.WIN
                : goalsFor < goalsAgainst ? MatchResult.LOSS : MatchResult.DRAW;
        return new TeamMatchResult(UUID.randomUUID(), Instant.now(), Side.A, "Les Rouges", null,
                goalsFor, goalsAgainst, result, List.of(HUGO, LEA, NINA,
                UUID.fromString("00000000-0000-0000-0000-000000000004")), goals);
    }
}
