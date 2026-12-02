package com.packsport.rating.internal.web;

import com.packsport.match.MatchSummary;
import com.packsport.rating.internal.service.MatchToRate;
import com.packsport.sport.Side;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;

/**
 * JSON of a match the logged-in player can still rate. The player's side comes first, so the
 * app shows "us 5 – 3 them" without knowing which side is A or B.
 *
 * @param location     null if none was given
 * @param myTeamName   null when the side uses its default name; the app translates it
 * @param otherTeamName same, for the other side
 * @param score        one entry per period (a single one in football)
 * @param closesAt     when rating closes (72 h after the score)
 * @param leftToRate   teammates neither rated nor skipped yet
 * @param teammates    by display name
 */
record MatchToRateResponse(
        UUID matchId,
        String sportCode,
        Instant playedAt,
        String location,
        String myTeamName,
        String otherTeamName,
        List<PeriodResponse> score,
        Instant closesAt,
        long leftToRate,
        List<TeammateResponse> teammates) {

    record PeriodResponse(int mine, int other) {
    }

    /**
     * @param photoUrl relative to the API; null if none
     * @param given    the values the player already gave, by category code; null until rated
     * @param skipped  the player said "Pas assez vu" (US-21)
     */
    record TeammateResponse(
            UUID playerId, String displayName, String handle, String photoUrl, boolean guest,
            Map<String, Double> given, boolean skipped) {
    }

    static MatchToRateResponse from(MatchToRate toRate) {
        MatchSummary match = toRate.match();
        boolean sideA = toRate.side() == Side.A;
        return new MatchToRateResponse(
                match.id(),
                match.sportCode(),
                match.playedAt(),
                match.location(),
                sideA ? match.sideAName() : match.sideBName(),
                sideA ? match.sideBName() : match.sideAName(),
                match.score().stream()
                        .map(period -> sideA
                                ? new PeriodResponse(period.sideA(), period.sideB())
                                : new PeriodResponse(period.sideB(), period.sideA()))
                        .toList(),
                toRate.closesAt(),
                toRate.leftToRate(),
                toRate.teammates().stream()
                        .map(teammate -> new TeammateResponse(
                                teammate.profile().id(),
                                teammate.profile().displayName(),
                                teammate.profile().handle(),
                                teammate.profile().photoUrl(),
                                teammate.profile().guest(),
                                teammate.given(),
                                teammate.skipped()))
                        .toList());
    }
}
