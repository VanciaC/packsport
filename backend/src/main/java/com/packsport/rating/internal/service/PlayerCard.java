package com.packsport.rating.internal.service;

import com.packsport.player.CardLooks.CardLook;
import com.packsport.player.PlayerProfile;
import com.packsport.rating.internal.model.CardPeriod;

import java.time.Instant;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.OptionalDouble;
import java.util.UUID;

/**
 * Everything the player card shows (US-29), values still on the 1 to 10 scale:
 * the web layer rounds them with {@link CardScale}.
 *
 * @param period        which matches count (RG-18)
 * @param periodStart   first instant counted, or when the match was played for
 *                      {@link CardPeriod#LAST_MATCH}; null for ALL_TIME or without a rated match
 * @param ratedBy       distinct players who rated this player in this sport and period
 * @param matchesRated  matches of the period in which this player received ratings
 * @param overall       mean of the radar categories (RG-11); empty until every one of them is shown
 * @param overallChange evolution of the overall rating (RG-17): over 30 days, against the 30 days
 *                      before for LAST_30_DAYS, or since the previous match for LAST_MATCH;
 *                      empty if unknown
 * @param categories    radar categories in display order (RG-12)
 * @param fairPlay      rated apart from the radar (§4.1); null if the sport has no fair-play category
 * @param atout         the title of the atout the player shows (US-56), e.g. "Le mur", or of a badge
 *                      (#307), e.g. "Phénomène"; null if none or hidden
 * @param atoutCode     #325: the code of that title; null without one
 * @param atoutTier     #307: the tier of that badge, BRONZE to LEGEND or MYTHIC; null for an atout or a badge
 *                      with a single level
 * @param atoutBadge    #317: the code of that badge, and its family: the crest on the frame is drawn
 *                      from them; null for an atout
 * @param matchesPlayed matches of the period the player played in, rated or not (US-33)
 * @param statTotals    each stat of the sport added up over those matches, e.g. GOALS → 7 (US-33)
 * @param manOfTheMatch how many of those matches the player was man of the match in (US-25); null if
 *                      the player hides it
 * @param record        how those matches ended for the player's side (US-33); without a score, none
 * @param lock          the latest match whose ratings the player cannot see yet (RG-04), counted
 *                      in no period; null if none
 * @param signedRatings US-58: the signed ratings of the match, for a one-match card, by rater name;
 *                      empty for the other periods
 * @param anonymousWaiting RG-05: for a one-match card, the match's only anonymous rating waits
 *                      for another one before it counts, so signing never reveals it
 * @param earlier       US-36: the matches the card is compared with (RG-17), for the follow-up on
 *                      its back; null for a one-match card
 * @param look          #300, #317: the pieces and settings the player picked for their card
 */
public record PlayerCard(
        PlayerProfile player,
        String sportCode,
        CardPeriod period,
        Instant periodStart,
        int ratedBy,
        int matchesRated,
        OptionalDouble overall,
        OptionalDouble overallChange,
        List<Line> categories,
        Line fairPlay,
        String atout,
        String atoutCode,
        String atoutTier,
        String atoutBadge,
        String atoutFamily,
        int matchesPlayed,
        Map<String, Integer> statTotals,
        Integer manOfTheMatch,
        Record record,
        Lock lock,
        List<SignedRating> signedRatings,
        boolean anonymousWaiting,
        Earlier earlier,
        CardLook look) {

    /**
     * US-36: what the player did in the matches the card is compared with, the same window as the
     * evolution (RG-17): the 30 days before for LAST_30_DAYS, otherwise the matches of the period
     * played more than 30 days ago. "4 goals, 2 more than the month before".
     *
     * @param matchesPlayed matches played in that window, rated or not
     * @param statTotals    each stat of the sport added up over them, in the sport's order
     * @param manOfTheMatch how many of them the player was man of the match in; null if hidden
     */
    public record Earlier(int matchesPlayed, Map<String, Integer> statTotals, Integer manOfTheMatch) {

        public Earlier {
            statTotals = Collections.unmodifiableMap(new LinkedHashMap<>(statTotals));
        }
    }

    /**
     * A rating its rater signed (US-58): "Hugo t'a donné 7.5".
     *
     * @param overall mean of the radar categories this rater gave
     * @param scores  each category this rater gave, fair play included
     */
    public record SignedRating(PlayerProfile rater, double overall, Map<String, Double> scores) {

        public SignedRating {
            scores = Collections.unmodifiableMap(new LinkedHashMap<>(scores));
        }
    }

    /** Won, drawn and lost matches of the period (US-33). */
    public record Record(int wins, int draws, int losses) {
    }

    /**
     * A match whose ratings stay hidden from the player until they rate in it (RG-04).
     *
     * @param closesAt when the window closes, and the match counts anyway
     * @param rated    players the player rated in it so far
     * @param required players to rate to see the ratings (two, or fewer in a tiny match)
     */
    public record Lock(UUID matchId, Instant playedAt, Instant closesAt, int rated, int required) {
    }

    public PlayerCard {
        categories = List.copyOf(categories);
        signedRatings = List.copyOf(signedRatings);
        // Kept in the sport's order (goals, then assists): a LinkedHashMap, not Map.copyOf.
        statTotals = Collections.unmodifiableMap(new LinkedHashMap<>(statTotals));
    }

    /**
     * One category of the card.
     *
     * @param value  mean of the per-match medians (RG-10); empty under three raters (RG-09)
     * @param change evolution (RG-17): value now minus the value it is compared with, like
     *               {@code overallChange}; empty when either is hidden
     */
    public record Line(String code, String name, int raterCount, OptionalDouble value, OptionalDouble change) {

        public boolean isShown() {
            return value.isPresent();
        }
    }
}
