package com.packsport.team.internal.web;

import com.packsport.match.MatchResult;
import com.packsport.match.TeamMatchResult;
import com.packsport.player.PlayerProfile;
import com.packsport.team.internal.service.TeamStats;
import com.packsport.team.internal.service.TeamStatsService.TeamPage;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;

/**
 * A team's page (US-11): its record, goals, form, latest matches, top scorers and men of the
 * match, over the matches it played as a side.
 *
 * @param form the latest results, latest first
 */
record TeamStatsResponse(
        int wins,
        int draws,
        int losses,
        int goalsFor,
        int goalsAgainst,
        List<MatchResult> form,
        List<RecentMatchResponse> recent,
        List<LeaderResponse> topScorers,
        List<LeaderResponse> menOfTheMatch) {

    /** @param opponentName null when the other side uses its default name */
    record RecentMatchResponse(UUID matchId, Instant playedAt, String opponentName, int goalsFor, int goalsAgainst,
            MatchResult result) {

        static RecentMatchResponse from(TeamMatchResult match) {
            return new RecentMatchResponse(match.matchId(), match.playedAt(), match.opponentName(), match.goalsFor(),
                    match.goalsAgainst(), match.result());
        }
    }

    /**
     * @param count    goals or titles for the team
     * @param photoUrl relative to the API; null if none
     */
    record LeaderResponse(UUID playerId, String displayName, String photoUrl, boolean guest, int count) {
    }

    static TeamStatsResponse from(TeamPage page) {
        TeamStats stats = page.stats();
        return new TeamStatsResponse(stats.wins(), stats.draws(), stats.losses(), stats.goalsFor(),
                stats.goalsAgainst(), stats.form(),
                stats.recent().stream().map(RecentMatchResponse::from).toList(),
                leaders(stats.topScorers(), page.profiles()),
                leaders(stats.menOfTheMatch(), page.profiles()));
    }

    private static List<LeaderResponse> leaders(List<TeamStats.Leader> leaders, Map<UUID, PlayerProfile> profiles) {
        return leaders.stream()
                .filter(leader -> profiles.containsKey(leader.playerId()))
                .map(leader -> {
                    PlayerProfile profile = profiles.get(leader.playerId());
                    return new LeaderResponse(profile.id(), profile.displayName(), profile.photoUrl(), profile.guest(),
                            leader.count());
                })
                .toList();
    }
}
