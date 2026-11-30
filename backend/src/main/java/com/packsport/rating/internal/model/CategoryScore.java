package com.packsport.rating.internal.model;

import java.util.OptionalDouble;

/**
 * What the player card shows for one category.
 *
 * @param raterCount distinct players who rated this category, all matches together (RG-09)
 * @param matchCount matches in which this category was rated
 * @param value      mean of the per-match medians (RG-10); empty while there are not enough
 *                   raters, and the card then shows "not enough ratings yet"
 */
public record CategoryScore(String categoryCode, int raterCount, int matchCount, OptionalDouble value) {

    public boolean isShown() {
        return value.isPresent();
    }
}
