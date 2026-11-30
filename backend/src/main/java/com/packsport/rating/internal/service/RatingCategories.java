package com.packsport.rating.internal.service;

import com.packsport.sport.SportCatalog;
import com.packsport.sport.SportConfig;
import com.packsport.sport.UnknownSportException;
import org.springframework.stereotype.Component;

import java.util.LinkedHashSet;
import java.util.Set;

/**
 * The categories a rating form must fill, shared by match ratings (US-20) and
 * self-assessments (US-04): every active category of the sport, fair play included.
 */
@Component
public class RatingCategories {

    private final SportCatalog sports;

    public RatingCategories(SportCatalog sports) {
        this.sports = sports;
    }

    /**
     * @throws UnknownSportException    if the sport is not active
     * @throws IllegalArgumentException if a category is unknown for the sport, or one is missing
     */
    public void checkComplete(String sportCode, Set<String> given) {
        SportConfig sport = sports.findActive(sportCode)
                .orElseThrow(() -> new UnknownSportException(sportCode));
        Set<String> expected = new LinkedHashSet<>();
        sport.ratingCategories().forEach(category -> expected.add(category.code()));

        Set<String> unknown = new LinkedHashSet<>(given);
        unknown.removeAll(expected);
        if (!unknown.isEmpty()) {
            throw new IllegalArgumentException("Unknown categories for " + sportCode + ": " + unknown);
        }
        Set<String> missing = new LinkedHashSet<>(expected);
        missing.removeAll(given);
        if (!missing.isEmpty()) {
            throw new IllegalArgumentException("Missing categories: " + missing);
        }
    }
}
