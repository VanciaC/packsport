package com.packsport.badge.internal.service.rule;

import java.util.List;
import java.util.OptionalDouble;

/**
 * How much a rating rose (spec §5, progression): the mean of the last {@value #SPAN} matches
 * against the mean of the first {@value #SPAN}. Averaging smooths one good or bad evening; the
 * two spans never overlap, so it takes {@value #MIN_MATCHES} rated matches.
 */
final class Progress {

    static final int SPAN = 3;
    static final int MIN_MATCHES = 2 * SPAN;

    private Progress() {
    }

    /** The rise, out of 10, of values in match order; empty under {@value #MIN_MATCHES} values. */
    static OptionalDouble gain(List<Double> values) {
        if (values.size() < MIN_MATCHES) {
            return OptionalDouble.empty();
        }
        return OptionalDouble.of(mean(values.subList(values.size() - SPAN, values.size()))
                - mean(values.subList(0, SPAN)));
    }

    /** The first span's mean, the starting point. */
    static OptionalDouble start(List<Double> values) {
        return values.size() < MIN_MATCHES ? OptionalDouble.empty() : OptionalDouble.of(mean(values.subList(0, SPAN)));
    }

    private static double mean(List<Double> values) {
        return values.stream().mapToDouble(Double::doubleValue).average().orElseThrow();
    }

    /** The values present of each match, in order: a hidden rating is skipped. */
    static List<Double> present(List<OptionalDouble> values) {
        return values.stream().filter(OptionalDouble::isPresent).map(OptionalDouble::getAsDouble).toList();
    }

    /** "+0,5": a gain in tenths, as the card writes it. */
    static String tenths(int tenths) {
        return "+" + (tenths / 10) + "," + (tenths % 10);
    }
}
