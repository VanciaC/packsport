package com.packsport.sport.internal.service;

import com.packsport.sport.InvalidScoreException;
import com.packsport.sport.PeriodScore;
import com.packsport.sport.Score;
import com.packsport.sport.Side;
import com.packsport.sport.SportRules;
import org.springframework.stereotype.Component;

import java.util.Optional;

/**
 * Football is scored as a single period (spec §7.11: "un score unique").
 * Draws are allowed. The same rules apply to every format (5, 7, 8 or 11 a side).
 */
@Component
public class FootballRules implements SportRules {

    public static final String SPORT_CODE = "FOOTBALL";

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
}
