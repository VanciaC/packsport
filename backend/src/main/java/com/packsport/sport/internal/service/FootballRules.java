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
 * Goals and assists are both optional: in a 5-a-side nobody remembers who scored what, so a stat
 * may be unknown ("Je sais plus", a null value), which counts as zero (#373).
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

    /** #373: no stat is required; the goals were until US-17 was relaxed. */
    @Override
    public void validatePlayerStats(Map<String, Integer> stats) {
        // Nothing to check: every football stat is optional.
    }

    /**
     * A player's goals and assists together cannot exceed their side's score: each goal has
     * at most one assist, and nobody assists their own goal. With 7 goals, a player can have
     * 4 goals and 3 assists, not 7 and 7.
     */
    @Override
    public void validatePlayerStats(Score score, Side side, Map<String, Integer> stats) {
        int sideScore = sideScore(score, side);
        int goals = counted(stats, GOALS);
        int assists = counted(stats, ASSISTS);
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
            int goals = counted(totals, GOALS);
            if (goals > sideScore) {
                throw new InvalidStatsException("Side " + side + " players have " + goals
                        + " goals in total, more than the side's score of " + sideScore);
            }
            int assists = counted(totals, ASSISTS);
            if (assists > sideScore) {
                throw new InvalidStatsException("Side " + side + " players have " + assists
                        + " assists in total, more than the side's score of " + sideScore);
            }
        }
    }

    /** A stat as it counts: zero when missing or unknown (#373). */
    private static int counted(Map<String, Integer> stats, String code) {
        Integer value = stats.get(code);
        return value == null ? 0 : value;
    }

    private int sideScore(Score score, Side side) {
        validate(score);
        PeriodScore result = score.periods().getFirst();
        return side == Side.A ? result.sideA() : result.sideB();
    }
}
