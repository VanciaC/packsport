package com.packsport.badge.internal.service.rule;

import com.packsport.badge.internal.model.BadgeFamily;

import java.util.List;

/**
 * A feat (#316): a badge with one level, the mythic one, above every legend. Unlike
 * {@link OneLevel} it counts, so the player sees how far the top is: "412 / 1 000".
 */
abstract class Feat implements BadgeRule {

    private final String code;
    private final String title;
    private final BadgeFamily family;
    private final int threshold;
    private final String goal;

    Feat(String code, String title, BadgeFamily family, int threshold, String goal) {
        this.code = code;
        this.title = title;
        this.family = family;
        this.threshold = threshold;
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
        return List.of(threshold);
    }

    @Override
    public final String goal(int threshold) {
        return goal;
    }

    @Override
    public final boolean mythic() {
        return true;
    }
}
