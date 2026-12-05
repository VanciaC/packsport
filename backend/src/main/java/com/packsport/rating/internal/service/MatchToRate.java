package com.packsport.rating.internal.service;

import com.packsport.match.MatchSummary;
import com.packsport.player.PlayerProfile;
import com.packsport.sport.Side;

import java.time.Instant;
import java.util.List;
import java.util.Map;

/**
 * A match the player can still rate, with the teammates to rate (US-20) and the opponents they
 * may rate if they wish (US-22).
 *
 * @param match     the match, its score included
 * @param side      the side the player was on
 * @param closesAt  when rating closes
 * @param teammates the other players of the same side, guests included, by display name
 * @param opponents the players of the other side, guests included, by display name: optional
 *                  (RG-02), so they never count as left to rate
 * @param stillRating how many other players of the match have not finished rating yet: rating
 *                  closes early once none is left and the player has finished too (#244). A count,
 *                  never who: the players asked for the number only
 * @param finished  the player has rated or skipped each teammate and rated their own side
 */
public record MatchToRate(
        MatchSummary match, Side side, Instant closesAt, List<RateablePlayer> teammates,
        List<RateablePlayer> opponents, int stillRating, boolean finished) {

    public MatchToRate {
        teammates = List.copyOf(teammates);
        opponents = List.copyOf(opponents);
    }

    /** How many teammates the player has neither rated nor skipped yet. */
    public long leftToRate() {
        return teammates.stream().filter(RateablePlayer::untouched).count();
    }

    /**
     * @param given   the values the player already gave, to prefill a change; null if not rated yet
     * @param signed  the rating given is signed (US-58); false until rated
     * @param skipped the player said "Pas assez vu" (US-21)
     */
    public record RateablePlayer(PlayerProfile profile, Map<String, Double> given, boolean signed, boolean skipped) {

        /** Neither rated nor skipped yet. */
        public boolean untouched() {
            return given == null && !skipped;
        }
    }
}
