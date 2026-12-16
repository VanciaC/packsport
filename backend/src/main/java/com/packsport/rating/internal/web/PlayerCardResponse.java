package com.packsport.rating.internal.web;

import com.packsport.player.CardLooks.CardLook;
import com.packsport.player.StrongFoot;
import com.packsport.rating.internal.model.CardPeriod;
import com.packsport.rating.internal.service.CardScale;
import com.packsport.rating.internal.service.PlayerCard;
import com.packsport.player.Sex;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.OptionalDouble;
import java.util.UUID;

/**
 * JSON of the player card (US-29). Each value comes twice, both out of 10: rounded to one
 * decimal as the card shows it ({@code rating}, {@code overall}) and raw ({@code value},
 * {@code overallValue}), which the radar chart uses (RG-13: branches graduated from 0 to 10).
 * A value is null while it has fewer than three raters (RG-09).
 *
 * @param period        which matches count (RG-18): ALL_TIME, SEASON, LAST_30_DAYS or LAST_MATCH
 * @param periodStart   first instant counted, or when the match was played for LAST_MATCH; null for
 *                      ALL_TIME or without a rated match
 * @param overallChange evolution of the overall rating (RG-17): over 30 days, against the 30 days
 *                      before for LAST_30_DAYS, or since the previous match for LAST_MATCH; one
 *                      decimal, signed; null when either value is hidden
 * @param photoUrl the profile photo (US-03), relative to the API; null if none
 * @param position the favourite position in the card's sport (US-03), a code of the sport's
 *                 positions (GET /api/sports); null if the player picked none or hides it
 * @param strongFoot RIGHT, LEFT or BOTH (US-03); null if the player picked none or hides it
 * @param atout the title of the atout the player shows (US-56), e.g. "Le mur", or of a badge (#307),
 *              e.g. "Phénomène"; null if none or hidden
 * @param atoutCode #325: the code of that title, e.g. WALL or badge:PEAK: an atout open to everyone has
 *              no badge, its crest is drawn from this code; null without a title
 * @param atoutTier #307: the tier of that badge, BRONZE to LEGEND or MYTHIC, for the card to look as rare;
 *              null for an atout or a badge with a single level
 * @param atoutBadge #317: the code of that badge, and its family, to draw its crest; null for an atout
 * @param matchesPlayed matches of the period the player played in, rated or not (US-33)
 * @param stats         each stat of the sport added up over those matches (goals, assists), in order
 * @param manOfTheMatch how many of those matches the player was man of the match in (US-25); null if
 *                      the player hides it
 * @param record        won, drawn and lost matches of the period (US-33)
 * @param sex           null when not defined (#183): never shown, only for agreement ("Femme du match")
 * @param lockedMatch   the latest match whose ratings the player cannot see yet (RG-04): counted in
 *                      no period until they rate in it or its window closes; only in the player's
 *                      own card, null otherwise or if none
 * @param signedRatings US-58: the signed ratings of the match, on a one-match card (LAST_MATCH,
 *                      MATCH) and only in the player's own card; empty otherwise
 * @param anonymousWaiting RG-05: on the player's own one-match card, the match's only anonymous
 *                      rating waits for another one before it counts
 * @param earlier       US-36: what the player did in the matches the card is compared with (the
 *                      window of {@code overallChange}), for the follow-up on the back of their
 *                      own card; null on someone else's card and on a one-match card
 * @param look          #300: the codes of the background, frame and accent colour the player picked,
 *                      CLASSIC for the default ones
 */
record PlayerCardResponse(
        UUID playerId,
        String displayName,
        String handle,
        String photoUrl,
        String position,
        StrongFoot strongFoot,
        boolean guest,
        String sportCode,
        CardPeriod period,
        Instant periodStart,
        int ratedBy,
        int matchesRated,
        Double overall,
        Double overallValue,
        Double overallChange,
        List<CategoryResponse> categories,
        FairPlayResponse fairPlay,
        String atout,
        String atoutCode,
        String atoutTier,
        String atoutBadge,
        String atoutFamily,
        int matchesPlayed,
        List<StatTotalResponse> stats,
        Integer manOfTheMatch,
        RecordResponse record,
        Sex sex,
        LockedMatchResponse lockedMatch,
        List<SignedRatingResponse> signedRatings,
        boolean anonymousWaiting,
        EarlierResponse earlier,
        CardLook look) {

    /**
     * @param matchesPlayed matches played in the compared window, rated or not
     * @param stats         each stat of the sport added up over them, in order
     * @param manOfTheMatch how many of them the player was man of the match in; null if hidden
     */
    record EarlierResponse(int matchesPlayed, List<StatTotalResponse> stats, Integer manOfTheMatch) {
    }

    /**
     * "Hugo t'a donné 7.5" (US-58).
     *
     * @param overall the mean of the radar categories this rater gave, one decimal
     * @param scores  each category this rater gave, fair play included, in the sport's order
     */
    record SignedRatingResponse(UUID raterId, String raterName, String raterPhotoUrl, Double overall,
            List<SignedScoreResponse> scores) {
    }

    record SignedScoreResponse(String code, Double value) {
    }

    /**
     * @param rated    players the player rated in that match so far
     * @param required players to rate to see the ratings
     * @param closesAt when the rating window closes: the match counts anyway from then on
     */
    record LockedMatchResponse(UUID matchId, Instant playedAt, Instant closesAt, int rated, int required) {
    }

    /** Won, drawn and lost matches of the period (US-33); a match without a score counts in none. */
    record RecordResponse(int wins, int draws, int losses) {
    }

    /** @param total the stat added up over the matches of the period, e.g. 7 goals */
    record StatTotalResponse(String code, int total) {
    }

    /** @param change evolution (RG-17), like {@code overallChange} */
    record CategoryResponse(
            String code, String name, Double rating, Double value, Double change, int raterCount, boolean shown) {
    }

    record FairPlayResponse(Double rating, Double value, Double change, int raterCount, boolean shown) {
    }

    /** @param ownCard whether the player looks at their own card: only they see the lock */
    static PlayerCardResponse from(PlayerCard card, boolean ownCard) {
        List<CategoryResponse> categories = card.categories().stream()
                .map(line -> new CategoryResponse(line.code(), line.name(), cardRating(line.value()),
                        raw(line.value()), cardRating(line.change()), line.raterCount(), line.isShown()))
                .toList();
        PlayerCard.Line fair = card.fairPlay();
        FairPlayResponse fairPlay = fair == null ? null : new FairPlayResponse(
                cardRating(fair.value()), raw(fair.value()), cardRating(fair.change()), fair.raterCount(),
                fair.isShown());
        return new PlayerCardResponse(card.player().id(), card.player().displayName(), card.player().handle(),
                card.player().photoUrl(), card.player().cardPosition(card.sportCode()),
                card.player().cardStrongFoot(), card.player().guest(), card.sportCode(), card.period(), card.periodStart(),
                card.ratedBy(), card.matchesRated(), cardRating(card.overall()), raw(card.overall()),
                cardRating(card.overallChange()), categories, fairPlay, card.atout(), card.atoutCode(), card.atoutTier(),
                card.atoutBadge(), card.atoutFamily(),
                card.matchesPlayed(),
                totals(card.statTotals()),
                card.manOfTheMatch(),
                new RecordResponse(card.record().wins(), card.record().draws(), card.record().losses()),
                card.player().sex(),
                ownCard && card.lock() != null ? lockedMatch(card.lock()) : null,
                ownCard ? card.signedRatings().stream().map(PlayerCardResponse::signedRating).toList() : List.of(),
                ownCard && card.anonymousWaiting(),
                ownCard && card.earlier() != null ? earlier(card.earlier()) : null,
                card.look());
    }

    private static List<StatTotalResponse> totals(Map<String, Integer> totals) {
        return totals.entrySet().stream().map(total -> new StatTotalResponse(total.getKey(), total.getValue())).toList();
    }

    private static EarlierResponse earlier(PlayerCard.Earlier earlier) {
        return new EarlierResponse(earlier.matchesPlayed(), totals(earlier.statTotals()), earlier.manOfTheMatch());
    }

    private static SignedRatingResponse signedRating(PlayerCard.SignedRating signed) {
        return new SignedRatingResponse(signed.rater().id(), signed.rater().displayName(), signed.rater().photoUrl(),
                CardScale.toCardValue(signed.overall()),
                signed.scores().entrySet().stream()
                        .map(score -> new SignedScoreResponse(score.getKey(), score.getValue()))
                        .toList());
    }

    private static LockedMatchResponse lockedMatch(PlayerCard.Lock lock) {
        return new LockedMatchResponse(lock.matchId(), lock.playedAt(), lock.closesAt(), lock.rated(),
                lock.required());
    }

    private static Double cardRating(OptionalDouble value) {
        return value.isPresent() ? CardScale.toCardValue(value.getAsDouble()) : null;
    }

    private static Double raw(OptionalDouble value) {
        return value.isPresent() ? value.getAsDouble() : null;
    }
}
