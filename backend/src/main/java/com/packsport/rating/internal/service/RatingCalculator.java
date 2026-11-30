package com.packsport.rating.internal.service;

import com.packsport.rating.internal.model.CategoryScore;
import com.packsport.rating.internal.model.RatingSummary;
import com.packsport.rating.internal.model.ReceivedRating;

import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.OptionalDouble;
import java.util.UUID;
import java.util.stream.Collectors;

/**
 * The rating rules of spec §4.3, kept in one place (spec §7.8). Pure functions: the
 * ratings come in, the numbers of the card come out; storing ratings is somebody else's job.
 *
 * <p>Values are not rounded here: rounding is a display concern of the apps.
 */
public final class RatingCalculator {

    /** RG-06: ratings go from 1 to 10, by half points (7, 7.5, 8...). */
    public static final double MIN_RATING = 1;
    public static final double MAX_RATING = 10;
    public static final double STEP = 0.5;

    /** RG-09: a category appears on the card from three distinct raters, all matches together. */
    public static final int MIN_RATERS = 3;

    private RatingCalculator() {
    }

    /**
     * Half points are exact in a double (7.5 is 7 + 1/2 in binary), so no rounding error can
     * creep in: a value is on the scale when twice its value is a whole number.
     *
     * @throws IllegalArgumentException if the value is outside the scale or not a half point (RG-06)
     */
    public static void checkScale(double value) {
        if (!(value >= MIN_RATING && value <= MAX_RATING)) { // also refuses NaN
            throw new IllegalArgumentException(
                    "A rating goes from %s to %s, got %s".formatted(MIN_RATING, MAX_RATING, value));
        }
        if (value / STEP != Math.rint(value / STEP)) {
            throw new IllegalArgumentException("A rating goes by steps of %s, got %s".formatted(STEP, value));
        }
    }

    /**
     * Checks a whole form: one value per category code, each on the scale (RG-06).
     *
     * @throws IllegalArgumentException if there is no value, one is missing or outside the scale
     */
    public static void checkScores(Map<String, Double> scores) {
        if (scores == null || scores.isEmpty()) {
            throw new IllegalArgumentException("A rating needs at least one category");
        }
        scores.forEach((code, value) -> {
            if (value == null) {
                throw new IllegalArgumentException("Category " + code + " has no value");
            }
            checkScale(value);
        });
    }

    /**
     * The median of the ratings (RG-07): the middle value once sorted. With an even count,
     * the mean of the two middle values (RG-08), so 1, 6, 7, 8 gives 6.5 and 6.5, 7 gives 6.75.
     *
     * @throws IllegalArgumentException if there is no rating, or one is outside the scale
     */
    public static double median(Collection<Double> values) {
        if (values.isEmpty()) {
            throw new IllegalArgumentException("The median needs at least one rating");
        }
        values.forEach(RatingCalculator::checkScale);
        List<Double> sorted = values.stream().sorted().toList();
        int middle = sorted.size() / 2;
        if (sorted.size() % 2 == 1) {
            return sorted.get(middle);
        }
        return (sorted.get(middle - 1) + sorted.get(middle)) / 2.0;
    }

    /**
     * The card value of one category: the median of each match, then the mean of those medians
     * (RG-10), shown only from {@link #MIN_RATERS} distinct raters (RG-09). Ratings of other
     * categories are ignored.
     */
    public static CategoryScore categoryScore(String categoryCode, Collection<ReceivedRating> ratings) {
        List<ReceivedRating> ofCategory = ratings.stream()
                .filter(rating -> rating.categoryCode().equals(categoryCode))
                .toList();

        // Map<matchId, ratings of that match>, like Laravel's collect($ratings)->groupBy('match_id')
        Map<UUID, List<Double>> valuesPerMatch = ofCategory.stream()
                .collect(Collectors.groupingBy(ReceivedRating::matchId,
                        Collectors.mapping(ReceivedRating::value, Collectors.toList())));

        int raterCount = (int) ofCategory.stream().map(ReceivedRating::raterId).distinct().count();
        OptionalDouble value = raterCount < MIN_RATERS
                ? OptionalDouble.empty()
                : valuesPerMatch.values().stream().mapToDouble(RatingCalculator::median).average();

        return new CategoryScore(categoryCode, raterCount, valuesPerMatch.size(), value);
    }

    /**
     * The whole card: one score per radar category, in the given order, and the overall rating,
     * the mean of those categories (RG-11). The overall rating waits until every category is
     * shown: averaging only some of them would let one well-rated category stand for the player.
     */
    public static RatingSummary summarize(List<String> radarCategoryCodes, Collection<ReceivedRating> ratings) {
        List<CategoryScore> categories = radarCategoryCodes.stream()
                .map(code -> categoryScore(code, ratings))
                .toList();

        boolean allShown = !categories.isEmpty() && categories.stream().allMatch(CategoryScore::isShown);
        OptionalDouble overall = allShown
                ? categories.stream().mapToDouble(score -> score.value().getAsDouble()).average()
                : OptionalDouble.empty();

        return new RatingSummary(categories, overall);
    }

    /**
     * RG-17: how much a value moved, {@code now - before}, e.g. +0.4 when a category went from
     * 7.1 to 7.5. Empty when either value is hidden (fewer than three raters, RG-09): a value
     * that just appeared has no evolution to show, rather than one measured from zero.
     */
    public static OptionalDouble change(OptionalDouble now, OptionalDouble before) {
        return now.isPresent() && before.isPresent()
                ? OptionalDouble.of(now.getAsDouble() - before.getAsDouble())
                : OptionalDouble.empty();
    }
}
