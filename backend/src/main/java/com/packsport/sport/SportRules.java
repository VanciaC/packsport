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
     * @param stats value per stat code; null when nobody remembers it (#373), which counts as zero
     * @throws InvalidStatsException if a required stat is missing
     */
    void validatePlayerStats(Map<String, Integer> stats);

    /**
     * Checks the stats of one player against the score of their side, e.g. in football a player
     * cannot have more goals and assists together than their side scored.
     *
     * @param side  the player's side
     * @param stats value per stat code; null when unknown (#373), which counts as zero
     * @throws InvalidStatsException if the stats don't fit the score
     */
    void validatePlayerStats(Score score, Side side, Map<String, Integer> stats);

    /**
     * Checks that the stats of each side are possible with this score, e.g. a football
     * side cannot have more goals, nor more assists, than its score.
     *
     * @param totalsBySide sum of each stat over the players of a side; a side without stats may be absent
     * @throws InvalidStatsException if the totals don't fit the score
     */
    void validateStatTotals(Score score, Map<Side, Map<String, Integer>> totalsBySide);
}
