package com.packsport.sport.internal.service;

import com.packsport.sport.InvalidScoreException;
import com.packsport.sport.InvalidStatsException;
import com.packsport.sport.PeriodScore;
import com.packsport.sport.Score;
import com.packsport.sport.Side;
import com.packsport.sport.SportRules;
import org.springframework.stereotype.Component;

import java.util.Map;
import java.util.Optional;

/**
 * Football is scored as a single period (spec §7.11: "un score unique").
 * Draws are allowed. The same rules apply to every format (5, 7, 8 or 11 a side).
 * Players enter their goals, and their assists only if they remember them (US-17).
 */
@Component
public class FootballRules implements SportRules {

    public static final String SPORT_CODE = "FOOTBALL";
    public static final String GOALS = "GOALS";

    @Override
    public String sportCode() {
        return SPORT_CODE;
    }

    @Override
    public void validate(Score score) {
        int periods = score.periods().size();
        if (periods != 1) {
            throw new InvalidScoreException("A football score has exactly one period, got " + periods);
        }
    }

    @Override
    public Optional<Side> winner(Score score) {
        validate(score);
        PeriodScore result = score.periods().getFirst();
        if (result.sideA() > result.sideB()) {
            return Optional.of(Side.A);
        }
        if (result.sideB() > result.sideA()) {
            return Optional.of(Side.B);
        }
        return Optional.empty();
    }

    @Override
    public void validatePlayerStats(Map<String, Integer> stats) {
        // Zero goals is an answer; a missing value is not.
        if (!stats.containsKey(GOALS)) {
            throw new InvalidStatsException("Goals are required, even when zero");
        }
    }

    /**
     * A side's goals cannot exceed its score. They can be lower: own goals count for
     * the other side and nobody enters them as their own.
     */
    @Override
    public void validateStatTotals(Score score, Map<Side, Map<String, Integer>> totalsBySide) {
        validate(score);
        PeriodScore result = score.periods().getFirst();
        for (Side side : Side.values()) {
            int goals = totalsBySide.getOrDefault(side, Map.of()).getOrDefault(GOALS, 0);
            int sideScore = side == Side.A ? result.sideA() : result.sideB();
            if (goals > sideScore) {
                throw new InvalidStatsException("Side " + side + " players have " + goals
                        + " goals in total, more than the side's score of " + sideScore);
            }
        }
    }
}
