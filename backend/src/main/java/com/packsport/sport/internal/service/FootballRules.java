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
    public static final String ASSISTS = "ASSISTS";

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
     * A player's goals and assists together cannot exceed their side's score: each goal has
     * at most one assist, and nobody assists their own goal. With 7 goals, a player can have
     * 4 goals and 3 assists, not 7 and 7.
     */
    @Override
    public void validatePlayerStats(Score score, Side side, Map<String, Integer> stats) {
        int sideScore = sideScore(score, side);
        int goals = stats.getOrDefault(GOALS, 0);
        int assists = stats.getOrDefault(ASSISTS, 0);
        if (goals + assists > sideScore) {
            throw new InvalidStatsException("A player has " + goals + " goals and " + assists
                    + " assists, more than their side's score of " + sideScore
                    + ": a goal has at most one assist, never by its scorer");
        }
    }

    /**
     * A side's goals cannot exceed its score. They can be lower: own goals count for
     * the other side and nobody enters them as their own. Its assists cannot exceed the score
     * either: a goal has at most one assist.
     */
    @Override
    public void validateStatTotals(Score score, Map<Side, Map<String, Integer>> totalsBySide) {
        for (Side side : Side.values()) {
            Map<String, Integer> totals = totalsBySide.getOrDefault(side, Map.of());
            int sideScore = sideScore(score, side);
            int goals = totals.getOrDefault(GOALS, 0);
            if (goals > sideScore) {
                throw new InvalidStatsException("Side " + side + " players have " + goals
                        + " goals in total, more than the side's score of " + sideScore);
            }
            int assists = totals.getOrDefault(ASSISTS, 0);
            if (assists > sideScore) {
                throw new InvalidStatsException("Side " + side + " players have " + assists
                        + " assists in total, more than the side's score of " + sideScore);
            }
        }
    }

    private int sideScore(Score score, Side side) {
        validate(score);
        PeriodScore result = score.periods().getFirst();
        return side == Side.A ? result.sideA() : result.sideB();
    }
}
