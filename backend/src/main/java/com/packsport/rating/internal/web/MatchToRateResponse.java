package com.packsport.rating.internal.web;

import com.packsport.match.TeamLook;
import com.packsport.match.MatchSummary;
import com.packsport.rating.internal.service.MatchToRate;
import com.packsport.sport.Side;
import com.packsport.player.PlayerProfile;
import com.packsport.player.Sex;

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
 * @param myCrestUrl   the crest of the team the player's side came from (#175), relative to the
 *                     API; null without a team or a crest
 * @param myColor      that team's colour code; null without a team or a colour
 * @param otherCrestUrl same, for the other side
 * @param otherColor   same, for the other side
 * @param score        one entry per period (a single one in football)
 * @param closesAt     when rating closes (72 h after the score)
 * @param leftToRate   teammates neither rated nor skipped yet
 * @param teammates    by display name
 * @param opponents    the other side, by display name; rating them is optional (US-22)
 * @param stillRating  the players of the match who have not finished rating yet, the logged-in
 *                     player included, by display name: rating closes early once none is left
 *                     (#244); never what anyone gave
 */
record MatchToRateResponse(
        UUID matchId,
        String sportCode,
        Instant playedAt,
        String location,
        String myTeamName,
        String otherTeamName,
        String myCrestUrl,
        String myColor,
        String otherCrestUrl,
        String otherColor,
        List<PeriodResponse> score,
        Instant closesAt,
        long leftToRate,
        List<RateablePlayerResponse> teammates,
        List<RateablePlayerResponse> opponents,
        List<WaitingPlayerResponse> stillRating) {

    record PeriodResponse(int mine, int other) {
    }

    /**
     * @param photoUrl relative to the API; null if none
     * @param given    the values the player already gave, by category code; null until rated
     * @param signed   the rating given is signed (US-58); false until rated
     * @param skipped  the player said "Pas assez vu" (US-21)
     * @param sex      null when not defined (#183), for grammatical agreement
     */
    record RateablePlayerResponse(
            UUID playerId, String displayName, String handle, String photoUrl, boolean guest,
            Map<String, Double> given, boolean signed, boolean skipped, Sex sex) {

        static RateablePlayerResponse from(MatchToRate.RateablePlayer player) {
            return new RateablePlayerResponse(
                    player.profile().id(),
                    player.profile().displayName(),
                    player.profile().handle(),
                    player.profile().photoUrl(),
                    player.profile().guest(),
                    player.given(),
                    player.signed(),
                    player.skipped(),
                    player.profile().sex());
        }
    }

    /**
     * A player the early closure waits for (#244).
     *
     * @param photoUrl relative to the API; null if none
     * @param sex      null when not defined (#183), for grammatical agreement
     */
    record WaitingPlayerResponse(UUID playerId, String displayName, String photoUrl, Sex sex) {

        static WaitingPlayerResponse from(PlayerProfile profile) {
            return new WaitingPlayerResponse(profile.id(), profile.displayName(), profile.photoUrl(), profile.sex());
        }
    }

    static MatchToRateResponse from(MatchToRate toRate, Map<UUID, TeamLook> looks) {
        MatchSummary match = toRate.match();
        boolean sideA = toRate.side() == Side.A;
        TeamLook mine = look(match.teamId(toRate.side()), looks);
        TeamLook other = look(match.teamId(sideA ? Side.B : Side.A), looks);
        return new MatchToRateResponse(
                match.id(),
                match.sportCode(),
                match.playedAt(),
                match.location(),
                sideA ? match.sideAName() : match.sideBName(),
                sideA ? match.sideBName() : match.sideAName(),
                mine == null ? null : mine.crestUrl(),
                mine == null ? null : mine.color(),
                other == null ? null : other.crestUrl(),
                other == null ? null : other.color(),
                match.score().stream()
                        .map(period -> sideA
                                ? new PeriodResponse(period.sideA(), period.sideB())
                                : new PeriodResponse(period.sideB(), period.sideA()))
                        .toList(),
                toRate.closesAt(),
                toRate.leftToRate(),
                toRate.teammates().stream().map(RateablePlayerResponse::from).toList(),
                toRate.opponents().stream().map(RateablePlayerResponse::from).toList(),
                toRate.stillRating().stream().map(WaitingPlayerResponse::from).toList());
    }

    private static TeamLook look(UUID teamId, Map<UUID, TeamLook> looks) {
        return teamId == null ? null : looks.get(teamId);
    }
}
