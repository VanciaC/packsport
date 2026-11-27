package com.packsport.sport;

import java.util.List;

/**
 * The score of a match, as a list of periods. Sport-agnostic: each {@link SportRules}
 * decides how many periods are allowed and who wins.
 */
public record Score(List<PeriodScore> periods) {

    public Score {
        if (periods == null || periods.isEmpty()) {
            throw new InvalidScoreException("A score needs at least one period");
        }
        periods = List.copyOf(periods);
    }

    /** Score of a sport played in a single period, like football. */
    public static Score of(int sideA, int sideB) {
        return new Score(List.of(new PeriodScore(sideA, sideB)));
    }
}
