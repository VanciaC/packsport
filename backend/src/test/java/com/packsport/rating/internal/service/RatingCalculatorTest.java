package com.packsport.rating.internal.service;

import com.packsport.rating.internal.model.CategoryScore;
import com.packsport.rating.internal.model.RatingSummary;
import com.packsport.rating.internal.model.ReceivedRating;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.ValueSource;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.OptionalDouble;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatIllegalArgumentException;
import static org.assertj.core.api.Assertions.within;

class RatingCalculatorTest {

    private static final String SHOOTING = "SHOOTING";
    private static final List<String> RADAR =
            List.of("SPEED", "TECHNIQUE", "PASSING", "SHOOTING", "DEFENDING", "TEAMWORK");

    private final UUID match1 = UUID.randomUUID();
    private final UUID match2 = UUID.randomUUID();
    private final UUID alice = UUID.randomUUID();
    private final UUID bruno = UUID.randomUUID();
    private final UUID chloe = UUID.randomUUID();
    private final UUID diego = UUID.randomUUID();

    /** Spec §4.4: five players rate Karim in shooting for one match. */
    @ParameterizedTest(name = "{0}: median {2}, not the mean {3}")
    @CsvSource(delimiter = ';', value = {
            "everybody is honest;   6,6,7,7,8;  7;   6.8",
            "one troll gives 1;     1,6,7,7,8;  7;   5.8",
            "one friend gives 10;   5,5,6,6,10; 6;   6.4",
            "two trolls give 1;     1,1,7,7,8;  7;   4.8",
            "three trolls out of 5; 1,1,1,7,8;  1;   3.6",
            "a really bad match;    2,3,3,4,4;  3;   3.2",
            "an even count;         1,6,7,8;    6.5; 5.5",
            "half points;           6.5,7,7.5,8.5,9; 7.5; 7.7",
            "half points, even;     6.5,7;      6.75; 6.75",
    })
    void medianFollowsTheExamplesOfTheSpec(String situation, String ratings, double median, double mean) {
        List<Double> values = Arrays.stream(ratings.split(",")).map(Double::valueOf).toList();

        assertThat(RatingCalculator.median(values)).isEqualTo(median);
        assertThat(values.stream().mapToDouble(Double::doubleValue).average().orElseThrow()).isCloseTo(mean, within(1e-9));
    }

    @Test
    void medianDoesNotDependOnTheOrder() {
        assertThat(RatingCalculator.median(List.of(8.0, 1.0, 7.0, 6.0))).isEqualTo(6.5);
        assertThat(RatingCalculator.median(List.of(9.0, 2.0, 5.5))).isEqualTo(5.5);
    }

    @Test
    void medianOfASingleRatingIsThatRating() {
        assertThat(RatingCalculator.median(List.of(4.5))).isEqualTo(4.5);
    }

    @Test
    void medianNeedsAtLeastOneRating() {
        assertThatIllegalArgumentException().isThrownBy(() -> RatingCalculator.median(List.of()));
    }

    @ParameterizedTest
    @ValueSource(doubles = {0, 0.5, 10.5, 11, -3, Double.NaN, Double.POSITIVE_INFINITY})
    void ratingsOutsideOneToTenAreRefused(double value) {
        assertThatIllegalArgumentException()
                .isThrownBy(() -> new ReceivedRating(match1, alice, SHOOTING, value))
                .withMessage("A rating goes from 1.0 to 10.0, got " + value);
        assertThatIllegalArgumentException().isThrownBy(() -> RatingCalculator.median(List.of(5.0, value)));
    }

    /** RG-06 (spec v0.3): the sliders go by half points. */
    @ParameterizedTest
    @ValueSource(doubles = {7.3, 7.25, 6.1, 9.99, 1.01})
    void ratingsBetweenTwoHalfPointsAreRefused(double value) {
        assertThatIllegalArgumentException()
                .isThrownBy(() -> new ReceivedRating(match1, alice, SHOOTING, value))
                .withMessage("A rating goes by steps of 0.5, got " + value);
    }

    @ParameterizedTest
    @ValueSource(doubles = {1, 1.5, 6, 7.5, 9.5, 10})
    void wholeAndHalfPointsAreAccepted(double value) {
        assertThat(new ReceivedRating(match1, alice, SHOOTING, value).value()).isEqualTo(value);
    }

    @Test
    void aCategoryWithTwoRatersIsNotShownYet() {
        CategoryScore score = RatingCalculator.categoryScore(SHOOTING, List.of(
                rating(match1, alice, 7),
                rating(match1, bruno, 8)));

        assertThat(score.isShown()).isFalse();
        assertThat(score.value()).isEmpty();
        assertThat(score.raterCount()).isEqualTo(2);
    }

    @Test
    void threeDistinctRatersOverSeveralMatchesAreEnough() {
        CategoryScore score = RatingCalculator.categoryScore(SHOOTING, List.of(
                rating(match1, alice, 7),
                rating(match1, bruno, 7),
                rating(match2, chloe, 6)));

        assertThat(score.isShown()).isTrue();
        assertThat(score.raterCount()).isEqualTo(3);
        assertThat(score.matchCount()).isEqualTo(2);
    }

    @Test
    void theSameRaterOverTwoMatchesCountsOnce() {
        CategoryScore score = RatingCalculator.categoryScore(SHOOTING, List.of(
                rating(match1, alice, 7),
                rating(match1, bruno, 7),
                rating(match2, alice, 6),
                rating(match2, bruno, 6)));

        assertThat(score.raterCount()).isEqualTo(2);
        assertThat(score.isShown()).isFalse();
    }

    @Test
    void cardValueIsTheMeanOfThePerMatchMedians() {
        // Match 1: 6, 7, 8 -> median 7. Match 2: 4, 5 -> median 4.5. Card: (7 + 4.5) / 2 = 5.75,
        // where the mean of all five ratings would be 6: each match weighs the same.
        CategoryScore score = RatingCalculator.categoryScore(SHOOTING, List.of(
                rating(match1, alice, 6),
                rating(match1, bruno, 7),
                rating(match1, chloe, 8),
                rating(match2, alice, 4),
                rating(match2, diego, 5)));

        assertThat(score.value()).hasValue(5.75);
    }

    @Test
    void cardValueWorksWithHalfPoints() {
        // Match 1: 6.5, 7, 7.5 -> median 7. Match 2: 8, 8.5 -> median 8.25. Card: 7.625.
        CategoryScore score = RatingCalculator.categoryScore(SHOOTING, List.of(
                rating(match1, alice, 6.5),
                rating(match1, bruno, 7),
                rating(match1, chloe, 7.5),
                rating(match2, alice, 8),
                rating(match2, diego, 8.5)));

        assertThat(score.value()).hasValue(7.625);
    }

    @Test
    void ratingsOfOtherCategoriesAreIgnored() {
        CategoryScore score = RatingCalculator.categoryScore(SHOOTING, List.of(
                rating(match1, alice, 7),
                rating(match1, bruno, 7),
                new ReceivedRating(match1, chloe, "SPEED", 2)));

        assertThat(score.raterCount()).isEqualTo(2);
        assertThat(score.isShown()).isFalse();
    }

    @Test
    void aCategoryNobodyRatedIsListedButNotShown() {
        CategoryScore score = RatingCalculator.categoryScore(SHOOTING, List.of());

        assertThat(score.raterCount()).isZero();
        assertThat(score.matchCount()).isZero();
        assertThat(score.isShown()).isFalse();
    }

    @Test
    void overallIsTheMeanOfTheSixCategories() {
        // One match, three raters; each category gets the same three ratings around its median.
        List<Integer> medians = List.of(5, 6, 7, 8, 6, 4);
        List<ReceivedRating> ratings = new ArrayList<>();
        for (int i = 0; i < RADAR.size(); i++) {
            int median = medians.get(i);
            ratings.add(new ReceivedRating(match1, alice, RADAR.get(i), median - 1));
            ratings.add(new ReceivedRating(match1, bruno, RADAR.get(i), median));
            ratings.add(new ReceivedRating(match1, chloe, RADAR.get(i), median + 1));
        }

        RatingSummary summary = RatingCalculator.summarize(RADAR, ratings);

        assertThat(summary.categories()).extracting(CategoryScore::categoryCode).containsExactlyElementsOf(RADAR);
        assertThat(summary.categories()).allMatch(CategoryScore::isShown);
        assertThat(summary.overall()).hasValue(6.0);
    }

    @Test
    void overallWaitsUntilEveryCategoryIsShown() {
        List<ReceivedRating> ratings = new ArrayList<>();
        for (String category : RADAR.subList(0, 5)) {
            ratings.add(new ReceivedRating(match1, alice, category, 8));
            ratings.add(new ReceivedRating(match1, bruno, category, 8));
            ratings.add(new ReceivedRating(match1, chloe, category, 8));
        }
        ratings.add(new ReceivedRating(match1, alice, "TEAMWORK", 8));

        RatingSummary summary = RatingCalculator.summarize(RADAR, ratings);

        assertThat(summary.categories()).filteredOn(CategoryScore::isShown).hasSize(5);
        assertThat(summary.overall()).isEmpty();
    }

    @Test
    void fairPlayStaysOutOfTheOverallRating() {
        List<ReceivedRating> ratings = new ArrayList<>();
        for (String category : RADAR) {
            ratings.add(new ReceivedRating(match1, alice, category, 6));
            ratings.add(new ReceivedRating(match1, bruno, category, 6));
            ratings.add(new ReceivedRating(match1, chloe, category, 6));
        }
        ratings.add(new ReceivedRating(match1, alice, "FAIR_PLAY", 1));
        ratings.add(new ReceivedRating(match1, bruno, "FAIR_PLAY", 1));
        ratings.add(new ReceivedRating(match1, chloe, "FAIR_PLAY", 1));

        RatingSummary summary = RatingCalculator.summarize(RADAR, ratings);

        assertThat(summary.categories()).extracting(CategoryScore::categoryCode).doesNotContain("FAIR_PLAY");
        assertThat(summary.overall()).hasValue(6.0);
        assertThat(RatingCalculator.categoryScore("FAIR_PLAY", ratings).value()).hasValue(1.0);
    }

    private ReceivedRating rating(UUID matchId, UUID raterId, double value) {
        return new ReceivedRating(matchId, raterId, SHOOTING, value);
    }

    @Test
    void aFullFormOnTheScaleIsAccepted() {
        RatingCalculator.checkScores(Map.of("SPEED", 1.0, "PASSING", 7.5, "SHOOTING", 10.0));
    }

    @Test
    void aFormNeedsAtLeastOneValue() {
        assertThatIllegalArgumentException().isThrownBy(() -> RatingCalculator.checkScores(Map.of()));
        assertThatIllegalArgumentException().isThrownBy(() -> RatingCalculator.checkScores(null));
    }

    @Test
    void everyValueOfAFormIsOnTheScale() {
        assertThatIllegalArgumentException()
                .isThrownBy(() -> RatingCalculator.checkScores(Map.of("SPEED", 7.0, "PASSING", 11.0)));
        assertThatIllegalArgumentException()
                .isThrownBy(() -> RatingCalculator.checkScores(Map.of("SPEED", 7.0, "PASSING", 7.2)));
    }

    @Test
    void aCategoryWithoutValueIsRejected() {
        Map<String, Double> scores = new HashMap<>();
        scores.put("SPEED", null);

        assertThatIllegalArgumentException().isThrownBy(() -> RatingCalculator.checkScores(scores))
                .withMessageContaining("SPEED");
    }

    @Test
    void changeIsTheDifferenceBetweenNowAndBefore() {
        // RG-17: a category went from 7.1 to 7.5, or down from 8 to 6.5.
        assertThat(RatingCalculator.change(OptionalDouble.of(7.5), OptionalDouble.of(7.1)).getAsDouble())
                .isCloseTo(0.4, within(1e-9));
        assertThat(RatingCalculator.change(OptionalDouble.of(6.5), OptionalDouble.of(8)))
                .hasValue(-1.5);
        assertThat(RatingCalculator.change(OptionalDouble.of(7), OptionalDouble.of(7)))
                .hasValue(0);
    }

    @Test
    void noChangeWhenEitherValueIsHidden() {
        // A value that just reached three raters has no evolution, rather than one from zero.
        assertThat(RatingCalculator.change(OptionalDouble.of(7), OptionalDouble.empty())).isEmpty();
        assertThat(RatingCalculator.change(OptionalDouble.empty(), OptionalDouble.of(7))).isEmpty();
    }
}
