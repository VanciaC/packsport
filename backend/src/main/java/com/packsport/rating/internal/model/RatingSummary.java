package com.packsport.rating.internal.model;

import java.util.List;
import java.util.OptionalDouble;

/**
 * The ratings of a player as the card shows them.
 *
 * @param categories one score per radar category, in display order (RG-12)
 * @param overall    mean of the radar categories (RG-11); empty until every one of them is shown
 */
public record RatingSummary(List<CategoryScore> categories, OptionalDouble overall) {

    public RatingSummary {
        categories = List.copyOf(categories);
    }
}
