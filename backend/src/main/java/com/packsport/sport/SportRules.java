package com.packsport.sport;

import java.util.Map;
import java.util.Optional;

/**
 * Scoring rules of one sport (spec §7.11). The rest of the application calls this
 * interface without knowing which sport is played.
 * <p>
 * Each implementation is a Spring bean; {@link SportCatalog} picks it by sport code.
 */
public interface SportRules {

    /** Code of the sport these rules apply to, as stored in the {@code sport} table. */
    String sportCode();

    /**
     * Checks that the score is possible in this sport.
     *
     * @throws InvalidScoreException if it is not
     */
    void validate(Score score);

    /**
     * Returns the winning side, or empty for a draw.
     *
     * @throws InvalidScoreException if the score is not valid for this sport
     */
    Optional<Side> winner(Score score);

    /**
     * Checks the stats one player entered for one match (US-17), e.g. which stats are
     * required. Stat codes and negative values are checked before, by the caller.
     *
     * @param stats value per stat code
     * @throws InvalidStatsException if a required stat is missing
     */
    void validatePlayerStats(Map<String, Integer> stats);

    /**
     * Checks that the stats of each side are possible with this score, e.g. a football
     * side cannot have more goals than its score.
     *
     * @param totalsBySide sum of each stat over the players of a side; a side without stats may be absent
     * @throws InvalidStatsException if the totals don't fit the score
     */
    void validateStatTotals(Score score, Map<Side, Map<String, Integer>> totalsBySide);
}
