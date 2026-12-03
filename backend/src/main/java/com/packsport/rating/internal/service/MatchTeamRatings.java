package com.packsport.rating.internal.service;

import com.packsport.rating.internal.model.CategoryScore;
import com.packsport.sport.Side;
import com.packsport.sport.SportConfig;

import java.time.Instant;
import java.util.List;
import java.util.Map;

/**
 * The collective ratings of a match (US-55), as one player sees them.
 *
 * @param closesAt   when rating closes; null while there is no score
 * @param open       the window is open (RG-04's window: 72 h from the score, or until everyone
 *                   has finished)
 * @param closedEarly closed before the end of the window, because everyone had finished (#244)
 * @param mySide     the side the player played on; null if they did not play
 * @param canRate    open, and the player attended with an account
 * @param categories the sport's collective criteria, in display order
 * @param sides      side A then side B
 */
public record MatchTeamRatings(
        Instant closesAt,
        boolean open,
        boolean closedEarly,
        Side mySide,
        boolean canRate,
        List<SportConfig.TeamCategory> categories,
        List<SideRatings> sides) {

    /**
     * @param name       the side's free name; null for the default one
     * @param raterCount distinct players who rated this side
     * @param scores     one per criterion: the median, shown from three raters (RG-07 to RG-09)
     * @param given      what the player gave this side; null if nothing
     */
    public record SideRatings(Side side, String name, int raterCount, List<CategoryScore> scores,
            Map<String, Double> given) {
    }
}
