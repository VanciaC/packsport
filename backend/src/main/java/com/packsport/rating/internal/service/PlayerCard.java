package com.packsport.rating.internal.service;

import com.packsport.player.PlayerProfile;

import java.util.List;
import java.util.OptionalDouble;

/**
 * Everything the player card shows (US-29), values still on the 1 to 10 scale:
 * the web layer converts them with {@link CardScale}.
 *
 * @param ratedBy      distinct players who rated this player in this sport ("rated by 12 players")
 * @param matchesRated matches in which this player received ratings
 * @param overall      mean of the radar categories (RG-11); empty until every one of them is shown
 * @param categories   radar categories in display order (RG-12)
 * @param fairPlay     rated apart from the radar (§4.1); null if the sport has no fair-play category
 */
public record PlayerCard(
        PlayerProfile player,
        String sportCode,
        int ratedBy,
        int matchesRated,
        OptionalDouble overall,
        List<Line> categories,
        Line fairPlay) {

    public PlayerCard {
        categories = List.copyOf(categories);
    }

    /**
     * One category of the card.
     *
     * @param value mean of the per-match medians (RG-10); empty under three raters (RG-09)
     */
    public record Line(String code, String name, int raterCount, OptionalDouble value) {

        public boolean isShown() {
            return value.isPresent();
        }
    }
}
