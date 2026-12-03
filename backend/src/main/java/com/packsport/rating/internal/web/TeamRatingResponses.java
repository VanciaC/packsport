package com.packsport.rating.internal.web;

import com.packsport.rating.internal.model.CategoryScore;
import com.packsport.rating.internal.service.MatchTeamRatings;
import com.packsport.rating.internal.service.TeamRatingSummary;
import com.packsport.sport.Side;
import com.packsport.sport.SportConfig;

import java.time.Instant;
import java.util.List;
import java.util.Map;

/** JSON of the collective ratings (US-55). */
final class TeamRatingResponses {

    private TeamRatingResponses() {
    }

    /**
     * @param value      the median (a match) or the mean of the medians (a team); null below
     *                   three raters (RG-09)
     * @param raterCount distinct players who rated this criterion
     */
    record CriterionScore(String code, Double value, int raterCount) {

        static CriterionScore from(CategoryScore score) {
            return new CriterionScore(score.categoryCode(),
                    score.value().isPresent() ? score.value().getAsDouble() : null, score.raterCount());
        }
    }

    /**
     * @param closesAt   null while there is no score
     * @param closedEarly rating closed before the end of the window: every player had finished (#244)
     * @param mySide     null if you did not play
     * @param canRate    the window is open and you played, with an account
     * @param categories the sport's collective criteria, in display order
     * @param sides      side A then side B
     */
    record MatchTeamRatingsResponse(Instant closesAt, boolean open, boolean closedEarly, Side mySide,
            boolean canRate,
            List<SportConfig.TeamCategory> categories, List<TeamRatingSideResponse> sides) {

        static MatchTeamRatingsResponse from(MatchTeamRatings ratings) {
            return new MatchTeamRatingsResponse(ratings.closesAt(), ratings.open(), ratings.closedEarly(),
                    ratings.mySide(),
                    ratings.canRate(), ratings.categories(),
                    ratings.sides().stream()
                            .map(side -> new TeamRatingSideResponse(side.side(), side.name(), side.raterCount(),
                                    side.scores().stream().map(CriterionScore::from).toList(), side.given()))
                            .toList());
        }
    }

    /**
     * @param name  null for the default name; the apps translate it
     * @param given what you gave this side; null if nothing
     */
    record TeamRatingSideResponse(Side side, String name, int raterCount, List<CriterionScore> scores,
            Map<String, Double> given) {
    }

    /** @param scores empty before the team's first collective rating */
    record TeamRatingSummaryResponse(int matchCount, int raterCount, List<CriterionScore> scores) {

        static TeamRatingSummaryResponse from(TeamRatingSummary summary) {
            return new TeamRatingSummaryResponse(summary.matchCount(), summary.raterCount(),
                    summary.scores().stream().map(CriterionScore::from).toList());
        }
    }
}
