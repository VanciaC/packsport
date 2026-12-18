package com.packsport.rating.internal.service;

import com.packsport.match.MatchResult;
import com.packsport.rating.internal.model.CardPeriod;
import com.packsport.sport.PeriodScore;
import com.packsport.sport.Side;

import java.time.Instant;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.OptionalDouble;
import java.util.UUID;

/**
 * The card history (US-18): one row per match of the period the player played (#343: rated or
 * not), latest first, each with the overall rating of that match only. Computed from the ratings, never
 * stored as a copy: a rating given late still changes its row until the window closes.
 *
 * @param periodStart first instant counted; null for every match
 */
public record CardHistory(CardPeriod period, Instant periodStart, List<Entry> matches) {

    public CardHistory {
        matches = List.copyOf(matches);
    }

    /**
     * @param side         the player's side
     * @param ownName      the free name of the player's side; null for the default name
     * @param opponentName the free name of the other side; null for the default name
     * @param score        the periods of the score, side A first in each
     * @param result       how it ended for the player; null without a score
     * @param overall      the overall rating of this match; empty while hidden (RG-09) or locked
     * @param locked       RG-04: the player has not rated enough players in it yet, so its
     *                     ratings stay hidden and the row only says it is waiting
     * @param raters       #343: distinct players whose ratings of this match count, so a match
     *                     short of raters (RG-09) says how many it has; 0 while locked
     * @param categories   each radar category of this match, in the sport's order (US-31: the
     *                     progress of one category); each empty while hidden or locked
     * @param stats        the player's own stats in it (US-17), in the sport's order, e.g. GOALS → 2;
     *                     a stat not entered counts 0
     * @param manOfTheMatch whether the player was man of the match in it (US-25, ties included);
     *                     null if the player hides it
     */
    public record Entry(UUID matchId, Instant playedAt, String location, Side side, String ownName,
            String opponentName, List<PeriodScore> score, MatchResult result, OptionalDouble overall,
            boolean locked, int raters, List<CategoryValue> categories, Map<String, Integer> stats, Boolean manOfTheMatch) {

        public Entry {
            score = List.copyOf(score);
            categories = List.copyOf(categories);
            stats = Collections.unmodifiableMap(new LinkedHashMap<>(stats));
        }
    }

    /** One radar category of one match; empty under 3 raters (RG-09) or while locked. */
    public record CategoryValue(String code, OptionalDouble value) {
    }
}
