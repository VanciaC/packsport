package com.packsport.rating.internal.web;

import com.packsport.rating.internal.service.CardScale;
import com.packsport.rating.internal.service.ViewComparison;

import java.time.Instant;
import java.util.List;
import java.util.OptionalDouble;

/**
 * JSON of the comparison between the player's view and the others' (US-30). Like the card,
 * each value comes out of 10 twice: rounded to one decimal ({@code …Rating}) and raw
 * ({@code …Value}, for the radar chart). {@code gap} is self minus others: positive means "I rate myself higher".
 * Values are null when a side is missing (no self-assessment, or under three raters).
 */
record ViewComparisonResponse(
        String sportCode,
        Instant selfAssessedAt,
        String comment,
        int ratedBy,
        List<ComparisonCategoryResponse> categories) {

    // Not "CategoryResponse": springdoc names schemas after the simple class name, so it would
    // merge with the card's CategoryResponse and the OpenAPI document would describe the wrong fields.
    record ComparisonCategoryResponse(
            String code,
            String name,
            Double othersRating,
            Double othersValue,
            Double selfRating,
            Double selfValue,
            Double gapRating,
            Double gapValue) {
    }

    static ViewComparisonResponse from(ViewComparison comparison) {
        List<ComparisonCategoryResponse> categories = comparison.categories().stream()
                .map(ViewComparisonResponse::category)
                .toList();
        return new ViewComparisonResponse(comparison.sportCode(), comparison.selfAssessedAt(), comparison.comment(),
                comparison.ratedBy(), categories);
    }

    private static ComparisonCategoryResponse category(ViewComparison.Line line) {
        Double othersRating = rating(line.others());
        Double selfRating = rating(line.self());
        // The rounded gap compares what the card shows, so it matches what the player sees.
        // Rounded again: 8.5 - 7.1 is 1.4000000000000004 in doubles.
        Double gapRating = othersRating != null && selfRating != null
                ? CardScale.toCardValue(selfRating - othersRating)
                : null;
        return new ComparisonCategoryResponse(line.code(), line.name(), othersRating, raw(line.others()), selfRating,
                raw(line.self()), gapRating, raw(line.gap()));
    }

    private static Double rating(OptionalDouble value) {
        return value.isPresent() ? CardScale.toCardValue(value.getAsDouble()) : null;
    }

    private static Double raw(OptionalDouble value) {
        return value.isPresent() ? value.getAsDouble() : null;
    }
}
