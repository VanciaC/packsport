package com.packsport.match.internal.model;

import com.packsport.sport.PeriodScore;
import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;

/** Points of each side in one period of the match score. Part of {@link Match}. */
@Embeddable
public class ScorePeriod {

    @Column(name = "side_a", nullable = false)
    private int sideA;

    @Column(name = "side_b", nullable = false)
    private int sideB;

    /** Required by JPA. Not meant to be called by application code. */
    protected ScorePeriod() {
    }

    ScorePeriod(PeriodScore period) {
        this.sideA = period.sideA();
        this.sideB = period.sideB();
    }

    PeriodScore toPeriodScore() {
        return new PeriodScore(sideA, sideB);
    }
}
