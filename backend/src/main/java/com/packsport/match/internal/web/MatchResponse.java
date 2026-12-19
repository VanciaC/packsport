package com.packsport.match.internal.web;

import com.packsport.match.TeamLook;
import com.packsport.match.TeamLooks;
import com.packsport.match.internal.model.Match;
import com.packsport.match.internal.model.PlayerStat;
import com.packsport.match.internal.model.StatDeclaration;
import com.packsport.sport.PeriodScore;
import com.packsport.sport.Side;

import java.time.Instant;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

/** JSON representation of a match returned by the API. */
record MatchResponse(
        UUID id,
        String sportCode,
        Instant playedAt,
        String location,
        UUID centerId,
        int playersPerSide,
        int maxSubstitutes,
        UUID createdBy,
        SideResponse sideA,
        SideResponse sideB,
        ScoreResponse score,
        List<PlayerStatsResponse> playerStats,
        Instant validatedAt,
        Instant validatesAt,
        Instant createdAt,
        boolean verified,
        Instant opponentAnswerBy,
        ScoreContest scoreContest,
        List<StatDeclarationResponse> statDeclarations,
        boolean statsOpen,
        Instant statsCloseAt,
        List<StatRequestResponse> statRequests,
        List<StatCorrectionResponse> statCorrections) {

    /*
     * verified (#270): the opponent is an app team that confirmed it played; only then does the
     * match count in the teams' records. opponentAnswerBy: while side B's team has not answered,
     * when its request expires; null otherwise. scoreContest (#297): null unless the score is contested.
     * statDeclarations (#350): the stats players declared for themselves, waiting for the manager
     * of their side; they count only once accepted. Empty once the stats are closed.
     * statsOpen (#373): stats can be entered, declared and answered now: from the score until the
     * end of the rating window, statsCloseAt (null while the match is not validated).
     * statRequests (#373): the players asked for their stats who have not answered yet.
     * statCorrections (#373): the players whose declared stats were corrected, until they see it.
     */

    /**
     * {@code name} is null when the side uses its default name; the apps translate it.
     * {@code referentId} is null when the creator manages the side.
     */
    /**
     * @param teamId   the team the side came from (US-53); null for a side composed by hand
     * @param crestUrl the team's crest, relative to the API (#175); null without a team or a crest
     * @param color    the team's colour code; null without a team or a colour
     */
    record SideResponse(String name, List<UUID> playerIds, UUID referentId, UUID teamId, String crestUrl,
            String color) {
    }

    /**
     * #297: a contested score, until both teams agree.
     *
     * @param proposed   the score proposed, to accept or answer with another
     * @param answerSide the side that must answer: A is the creator, B the opponent team
     * @param answerBy   without an agreement by then, the match is deleted
     */
    record ScoreContest(List<PeriodScore> proposed, Side answerSide, Instant answerBy) {

        /** Null when the score is not contested. */
        static ScoreContest of(Match match) {
            return match.proposedScore()
                    .map(score -> new ScoreContest(score.periods(), match.scoreAnswerSide(),
                            match.contestEndsAt().orElseThrow()))
                    .orElse(null);
        }
    }

    /** Null in the response until somebody enters the score. */
    record ScoreResponse(List<PeriodScore> periods, UUID enteredBy, Instant enteredAt) {
    }

    /** Stats of one player, e.g. {@code {"GOALS": 2}}. Players without stats are not listed. */
    record PlayerStatsResponse(UUID playerId, Map<String, Integer> stats, UUID enteredBy, Instant enteredAt) {
    }

    /**
     * #350: what one player declared, e.g. {@code {"GOALS": 2}}, waiting for an answer; a null
     * value says they don't remember it (#373).
     */
    record StatDeclarationResponse(UUID playerId, Map<String, Integer> stats, Instant declaredAt) {
    }

    /** #373: a player asked for their stats, waiting for their answer. */
    record StatRequestResponse(UUID playerId, UUID askedBy, Instant askedAt) {
    }

    /** #373: a player whose declared stats were corrected, until they have seen it. */
    record StatCorrectionResponse(UUID playerId, UUID correctedBy, Instant correctedAt) {
    }

    static MatchResponse from(Match match, TeamLooks teamLooks) {
        Instant now = Instant.now();
        Map<UUID, TeamLook> looks = teamLooks.of(java.util.Arrays.asList(match.teamId(Side.A), match.teamId(Side.B)));
        return new MatchResponse(
                match.getId(),
                match.getSportCode(),
                match.getPlayedAt(),
                match.getLocation(),
                match.getCenterId(),
                match.getPlayersPerSide(),
                match.getMaxSubstitutes(),
                match.getCreatedBy(),
                side(match, Side.A, looks),
                side(match, Side.B, looks),
                match.score()
                        .map(score -> new ScoreResponse(score.periods(), match.getScoreEnteredBy(), match.getScoreEnteredAt()))
                        .orElse(null),
                playerStats(match),
                match.validatedAt(Instant.now()).orElse(null),
                match.validatesAt(),
                match.getCreatedAt(),
                match.isVerified(),
                match.opponentAnswerBy().orElse(null),
                ScoreContest.of(match),
                declarations(match, now),
                match.areStatsOpen(now),
                match.statsCloseAt(now).orElse(null),
                match.getStatRequests().stream()
                        .map(request -> new StatRequestResponse(request.getPlayerId(), request.getAskedBy(),
                                request.getAskedAt()))
                        .sorted(Comparator.comparing(StatRequestResponse::playerId))
                        .toList(),
                match.getStatCorrections().stream()
                        .map(correction -> new StatCorrectionResponse(correction.getPlayerId(),
                                correction.getCorrectedBy(), correction.getCorrectedAt()))
                        .sorted(Comparator.comparing(StatCorrectionResponse::playerId))
                        .toList());
    }

    private static List<StatDeclarationResponse> declarations(Match match, Instant now) {
        if (!match.areStatsOpen(now)) {
            return List.of();
        }
        return match.getDeclarations().stream()
                .collect(Collectors.groupingBy(StatDeclaration::getPlayerId))
                .values().stream()
                .map(declared -> new StatDeclarationResponse(declared.getFirst().getPlayerId(),
                        byCode(declared, StatDeclaration::getStatCode, StatDeclaration::getValue),
                        declared.getFirst().getDeclaredAt()))
                .sorted(Comparator.comparing(StatDeclarationResponse::playerId))
                .toList();
    }

    private static SideResponse side(Match match, Side side, Map<UUID, TeamLook> looks) {
        TeamLook look = match.teamId(side) == null ? null : looks.get(match.teamId(side));
        return new SideResponse(match.sideName(side), match.playerIds(side), match.referentId(side),
                match.teamId(side), look == null ? null : look.crestUrl(), look == null ? null : look.color());
    }

    // A player's stats are always entered together, so they share the same author and time.
    private static List<PlayerStatsResponse> playerStats(Match match) {
        return match.getStats().stream()
                .collect(Collectors.groupingBy(PlayerStat::getPlayerId))
                .values().stream()
                .map(stats -> {
                    PlayerStat first = stats.getFirst();
                    Map<String, Integer> values = byCode(stats, PlayerStat::getStatCode, PlayerStat::getValue);
                    return new PlayerStatsResponse(first.getPlayerId(), values, first.getEnteredBy(), first.getEnteredAt());
                })
                .sorted(Comparator.comparing(PlayerStatsResponse::playerId))
                .toList();
    }

    /** Values by stat code, nulls kept (#373: "Je sais plus"), which Collectors.toMap refuses. */
    private static <T> Map<String, Integer> byCode(List<T> stats, Function<T, String> code, Function<T, Integer> value) {
        Map<String, Integer> values = new HashMap<>();
        stats.forEach(stat -> values.put(code.apply(stat), value.apply(stat)));
        return values;
    }
}
