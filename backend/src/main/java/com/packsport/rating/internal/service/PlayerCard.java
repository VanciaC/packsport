package com.packsport.rating.internal.service;

import com.packsport.player.PlayerProfile;
import com.packsport.rating.internal.model.CardPeriod;

import java.time.Instant;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.OptionalDouble;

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
 * @param overallChange evolution of the overall rating over 30 days (RG-17), or since the previous
 *                      match for LAST_MATCH; empty if unknown
 * @param categories    radar categories in display order (RG-12)
 * @param fairPlay      rated apart from the radar (§4.1); null if the sport has no fair-play category
 * @param atout         the title of the atout the player shows (US-56), e.g. "Le mur"; null if none or hidden
 * @param matchesPlayed matches of the period the player played in, rated or not (US-33)
 * @param statTotals    each stat of the sport added up over those matches, e.g. GOALS → 7 (US-33)
 * @param manOfTheMatch how many of those matches the player was man of the match in (US-25); null if
 *                      the player hides it
 * @param record        how those matches ended for the player's side (US-33); without a score, none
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
        int matchesPlayed,
        Map<String, Integer> statTotals,
        Integer manOfTheMatch,
        Record record) {

    /** Won, drawn and lost matches of the period (US-33). */
    public record Record(int wins, int draws, int losses) {
    }

    public PlayerCard {
        categories = List.copyOf(categories);
        // Kept in the sport's order (goals, then assists): a LinkedHashMap, not Map.copyOf.
        statTotals = Collections.unmodifiableMap(new LinkedHashMap<>(statTotals));
    }

    /**
     * One category of the card.
     *
     * @param value  mean of the per-match medians (RG-10); empty under three raters (RG-09)
     * @param change evolution over 30 days (RG-17): value now minus value 30 days ago, same
     *               period; empty when either is hidden
     */
    public record Line(String code, String name, int raterCount, OptionalDouble value, OptionalDouble change) {

        public boolean isShown() {
            return value.isPresent();
        }
    }
}
