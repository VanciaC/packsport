package com.packsport.sport;

/**
 * Points scored by each side during one period (the whole match in football,
 * a set in badminton, an end in pétanque).
 */
public record PeriodScore(int sideA, int sideB) {

    public PeriodScore {
        if (sideA < 0 || sideB < 0) {
            throw new InvalidScoreException("A score cannot be negative: " + sideA + "-" + sideB);
        }
    }
}
