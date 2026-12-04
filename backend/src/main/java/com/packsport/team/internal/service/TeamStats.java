package com.packsport.team.internal.service;

import com.packsport.match.MatchResult;
import com.packsport.match.TeamMatchResult;

import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

/**
 * What a team's page adds up over the matches it played as a side (US-11): its record and goals,
 * its form, its latest matches, its top scorers and its men of the match.
 *
 * @param form          the results of the latest matches, latest first, at most {@link #FORM}
 * @param recent        the latest matches, latest first, at most {@link #RECENT}
 * @param topScorers    most goals first, at most {@link #LEADERS}; nobody without a goal
 * @param menOfTheMatch most titles first, at most {@link #LEADERS}; only players of the team's side
 */
public record TeamStats(
        int wins,
        int draws,
        int losses,
        int goalsFor,
        int goalsAgainst,
        List<MatchResult> form,
        List<TeamMatchResult> recent,
        List<Leader> topScorers,
        List<Leader> menOfTheMatch) {

    public static final int FORM = 5;
    public static final int RECENT = 5;
    public static final int LEADERS = 3;

    /** A player and how many goals or titles they have for the team. */
    public record Leader(UUID playerId, int count) {
    }

    /**
     * @param matches latest first, as {@link com.packsport.match.MatchDirectory#playedByTeam} gives them
     * @param winners the men of the match by match id, ties included
     */
    public static TeamStats of(List<TeamMatchResult> matches, Map<UUID, List<UUID>> winners) {
        Map<UUID, Integer> goals = new HashMap<>();
        Map<UUID, Integer> titles = new HashMap<>();
        for (TeamMatchResult match : matches) {
            match.goalsByPlayer().forEach((player, count) -> goals.merge(player, count, Integer::sum));
            // A man of the match of the other side is no title of this team.
            winners.getOrDefault(match.matchId(), List.of()).stream()
                    .filter(match.playerIds()::contains)
                    .forEach(player -> titles.merge(player, 1, Integer::sum));
        }
        return new TeamStats(
                count(matches, MatchResult.WIN),
                count(matches, MatchResult.DRAW),
                count(matches, MatchResult.LOSS),
                matches.stream().mapToInt(TeamMatchResult::goalsFor).sum(),
                matches.stream().mapToInt(TeamMatchResult::goalsAgainst).sum(),
                matches.stream().limit(FORM).map(TeamMatchResult::result).toList(),
                matches.stream().limit(RECENT).toList(),
                leaders(goals),
                leaders(titles));
    }

    private static int count(List<TeamMatchResult> matches, MatchResult result) {
        return (int) matches.stream().filter(match -> match.result() == result).count();
    }

    /** The highest counts first; on a tie, a stable order by player id. */
    private static List<Leader> leaders(Map<UUID, Integer> counts) {
        return counts.entrySet().stream()
                .filter(entry -> entry.getValue() > 0)
                .map(entry -> new Leader(entry.getKey(), entry.getValue()))
                .sorted(Comparator.comparingInt(Leader::count).reversed().thenComparing(Leader::playerId))
                .limit(LEADERS)
                .toList();
    }
}
