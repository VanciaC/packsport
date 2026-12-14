package com.packsport.badge.internal.service.rule;

import com.packsport.badge.internal.model.BadgeFamily;

import java.util.List;

/** A badge with a single level, unlocked once {@link #earned} holds. */
abstract class OneLevel implements BadgeRule {

    private final String code;
    private final String title;
    private final BadgeFamily family;
    private final String goal;

    OneLevel(String code, String title, BadgeFamily family, String goal) {
        this.code = code;
        this.title = title;
        this.family = family;
        this.goal = goal;
    }

    abstract boolean earned(PlayerRecord record);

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
        return List.of(1);
    }

    @Override
    public final String goal(int threshold) {
        return goal;
    }

    @Override
    public final int measure(PlayerRecord record) {
        return earned(record) ? 1 : 0;
    }
}
