package com.packsport.rating.internal.web;

import com.packsport.rating.internal.service.CardScale;
import com.packsport.rating.internal.service.ViewComparison;

import java.time.Instant;
import java.util.List;
import java.util.OptionalDouble;

/**
 * JSON of the comparison between the player's view and the others' (US-30). Like the card,
 * each value comes out of 100 ({@code …Rating}) and raw on 1 to 10 ({@code …Value}, for the
 * radar chart). {@code gap} is self minus others: positive means "I rate myself higher".
 * Values are null when a side is missing (no self-assessment, or under three raters).
 */
record ViewComparisonResponse(
        String sportCode,
        Instant selfAssessedAt,
        String comment,
        int ratedBy,
        List<CategoryResponse> categories) {

    record CategoryResponse(
            String code,
            String name,
            Integer othersRating,
            Double othersValue,
            Integer selfRating,
            Integer selfValue,
            Integer gapRating,
            Double gapValue) {
    }

    static ViewComparisonResponse from(ViewComparison comparison) {
        List<CategoryResponse> categories = comparison.categories().stream()
                .map(ViewComparisonResponse::category)
                .toList();
        return new ViewComparisonResponse(comparison.sportCode(), comparison.selfAssessedAt(), comparison.comment(),
                comparison.ratedBy(), categories);
    }

    private static CategoryResponse category(ViewComparison.Line line) {
        Integer othersRating = rating(line.others());
        Integer selfRating = line.self().isPresent() ? CardScale.toCardRating(line.self().getAsInt()) : null;
        // The gap out of 100 compares what the card shows, so it matches what the player sees.
        Integer gapRating = othersRating != null && selfRating != null ? selfRating - othersRating : null;
        return new CategoryResponse(line.code(), line.name(), othersRating, raw(line.others()), selfRating,
                line.self().isPresent() ? line.self().getAsInt() : null, gapRating, raw(line.gap()));
    }

    private static Integer rating(OptionalDouble value) {
        return value.isPresent() ? CardScale.toCardRating(value.getAsDouble()) : null;
    }

    private static Double raw(OptionalDouble value) {
        return value.isPresent() ? value.getAsDouble() : null;
    }
}
