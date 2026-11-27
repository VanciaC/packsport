package com.packsport.sport;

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
}
