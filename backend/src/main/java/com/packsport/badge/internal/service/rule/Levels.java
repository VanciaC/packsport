package com.packsport.badge.internal.service.rule;

import com.packsport.badge.internal.model.BadgeFamily;

import java.util.List;
import java.util.function.IntFunction;

/** A badge with levels over a count: 10 / 25 / 50 / 100 matches. */
abstract class Levels implements BadgeRule {

    private final String code;
    private final String title;
    private final BadgeFamily family;
    private final List<Integer> thresholds;
    private final IntFunction<String> goal;

    Levels(String code, String title, BadgeFamily family, List<Integer> thresholds, IntFunction<String> goal) {
        this.code = code;
        this.title = title;
        this.family = family;
        this.thresholds = List.copyOf(thresholds);
        this.goal = goal;
    }

    @Override
    public final String code() {
        return code;
    }

    @Override
    public final String title() {
        return title;
    }

    @Override
    public final BadgeFamily family() {
        return family;
    }

    @Override
    public final List<Integer> thresholds() {
        return thresholds;
    }

    @Override
    public final String goal(int threshold) {
        return goal.apply(threshold);
    }

    static String plural(int count, String one, String many) {
        return count + " " + (count > 1 ? many : one);
    }
}
