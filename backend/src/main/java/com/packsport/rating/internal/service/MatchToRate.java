package com.packsport.rating.internal.service;

import com.packsport.match.MatchSummary;
import com.packsport.player.PlayerProfile;
import com.packsport.sport.Side;

import java.time.Instant;
import java.util.List;
import java.util.Map;

/**
 * A match the player can still rate, with the teammates to rate (US-20).
 *
 * @param match     the match, its score included
 * @param side      the side the player was on
 * @param closesAt  when rating closes
 * @param teammates the other players of the same side, guests included, by display name
 */
public record MatchToRate(MatchSummary match, Side side, Instant closesAt, List<Teammate> teammates) {

    public MatchToRate {
        teammates = List.copyOf(teammates);
    }

    /** How many teammates the player has neither rated nor skipped yet. */
    public long leftToRate() {
        return teammates.stream().filter(Teammate::leftToRate).count();
    }

    /**
     * @param given   the values the player already gave, to prefill a change; null if not rated yet
     * @param skipped the player said "Pas assez vu" (US-21)
     */
    public record Teammate(PlayerProfile profile, Map<String, Double> given, boolean skipped) {

        public boolean leftToRate() {
            return given == null && !skipped;
        }
    }
}
