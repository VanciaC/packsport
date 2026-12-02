package com.packsport.rating.internal.service;

import com.packsport.rating.internal.model.CategoryScore;

import java.util.List;

/**
 * A team's collective ratings over its matches (US-55): per criterion, the mean of the
 * per-match medians (RG-10), shown from three distinct raters (RG-09).
 *
 * @param matchCount matches of the team with at least one collective rating
 * @param raterCount distinct players who rated the team
 * @param scores     one per criterion of the team's sport; empty before the first rating
 */
public record TeamRatingSummary(int matchCount, int raterCount, List<CategoryScore> scores) {
}
