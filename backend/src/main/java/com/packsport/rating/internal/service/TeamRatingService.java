package com.packsport.rating.internal.service;

import com.packsport.match.MatchDirectory;
import com.packsport.match.MatchSummary;
import com.packsport.player.PlayerDirectory;
import com.packsport.rating.internal.model.ReceivedRating;
import com.packsport.rating.internal.model.TeamRating;
import com.packsport.rating.internal.repository.TeamRatingRepository;
import com.packsport.sport.Side;
import com.packsport.sport.SportCatalog;
import com.packsport.sport.SportConfig;
import com.packsport.sport.UnknownSportException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.Collection;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

/**
 * Rating the collective performance of a side (US-55). A player who attended rates their side,
 * and the other one if they wish, on the sport's collective criteria, during the same window as
 * the player ratings (72 h from the score). Shown like a player card: the median per criterion,
 * from three raters (RG-07 to RG-09), never who gave what. No unlock rule (RG-04): the ratings are
 * about the side, nobody's own.
 */
@Service
@Transactional(readOnly = true)
public class TeamRatingService {

    private final TeamRatingRepository ratings;
    private final MatchDirectory matches;
    private final SportCatalog sports;
    private final PlayerDirectory players;

    public TeamRatingService(TeamRatingRepository ratings, MatchDirectory matches, SportCatalog sports,
            PlayerDirectory players) {
        this.ratings = ratings;
        this.matches = matches;
        this.sports = sports;
        this.players = players;
    }

    /**
     * Rates a side, or replaces the rating already given to it.
     *
     * @param scores value per criterion, every criterion of the sport, 1 to 10 by half points
     * @return the rating, or empty if no match has this id
     * @throws IllegalArgumentException if the rater did not attend (RG-01) or is a guest, a
     *                                  criterion is unknown or missing, or a value is off the scale
     * @throws RatingClosedException    if the score is not entered yet or the window is over
     */
    @Transactional
    public Optional<TeamRating> rate(UUID matchId, UUID raterId, Side side, Map<String, Double> scores) {
        return matches.findSummary(matchId).map(match -> {
            if (!match.attended(raterId)) {
                throw new IllegalArgumentException("Only players who attended the match can rate it");
            }
            if (players.isGuest(raterId)) {
                throw new IllegalArgumentException("A guest cannot rate");
            }
            Instant now = Instant.now();
            if (!match.hasScore()) {
                throw new RatingClosedException("Rating opens once the score is entered");
            }
            if (!RatingWindow.isOpen(match.scoreEnteredAt(), now)) {
                throw new RatingClosedException("Rating closed " + RatingWindow.DURATION.toHours()
                        + " hours after the score was entered");
            }
            checkComplete(categoriesOf(match.sportCode()), scores.keySet());
            return ratings.findByMatchIdAndRaterIdAndSide(matchId, raterId, side)
                    .map(existing -> {
                        existing.replaceScores(scores, now);
                        return existing;
                    })
                    .orElseGet(() -> ratings.save(new TeamRating(matchId, match.sportCode(), raterId, side, scores, now)));
        });
    }

    /**
     * Both sides' collective ratings, and what the player gave each.
     *
     * @return empty if no match has this id
     */
    public Optional<MatchTeamRatings> forMatch(UUID matchId, UUID viewerId) {
        return matches.findSummary(matchId).map(match -> {
            Instant now = Instant.now();
            List<SportConfig.TeamCategory> categories = categoriesOf(match.sportCode());
            List<TeamRating> all = ratings.findByMatchId(matchId);
            boolean open = RatingWindow.isOpen(match.scoreEnteredAt(), now);
            Side mySide = match.sideOf(viewerId).orElse(null);
            boolean canRate = open && mySide != null && !players.isGuest(viewerId);
            List<MatchTeamRatings.SideRatings> sides = List.of(Side.A, Side.B).stream()
                    .map(side -> sideRatings(match, side, categories, all, viewerId))
                    .toList();
            return new MatchTeamRatings(RatingWindow.closesAt(match.scoreEnteredAt()).orElse(null), open, mySide,
                    canRate, categories, sides);
        });
    }

    /** A team's collective ratings over the matches it played as a side (US-53, US-55). */
    public TeamRatingSummary forTeam(UUID teamId) {
        Map<UUID, Side> sides = matches.sidesOfTeam(teamId);
        List<TeamRating> ofTeam = sides.isEmpty() ? List.of() : ratings.findByMatchIdIn(sides.keySet()).stream()
                .filter(rating -> rating.getSide() == sides.get(rating.getMatchId()))
                .toList();
        if (ofTeam.isEmpty()) {
            return new TeamRatingSummary(0, 0, List.of());
        }
        List<ReceivedRating> received = ofTeam.stream().flatMap(rating -> rating.toReceivedRatings().stream()).toList();
        return new TeamRatingSummary(
                (int) ofTeam.stream().map(TeamRating::getMatchId).distinct().count(),
                raterCount(ofTeam),
                categoriesOf(ofTeam.getFirst().getSportCode()).stream()
                        .map(category -> RatingCalculator.categoryScore(category.code(), received))
                        .toList());
    }

    private static MatchTeamRatings.SideRatings sideRatings(MatchSummary match, Side side,
            List<SportConfig.TeamCategory> categories, List<TeamRating> all, UUID viewerId) {
        List<TeamRating> ofSide = all.stream().filter(rating -> rating.getSide() == side).toList();
        List<ReceivedRating> received = ofSide.stream().flatMap(rating -> rating.toReceivedRatings().stream()).toList();
        Map<String, Double> given = ofSide.stream()
                .filter(rating -> rating.getRaterId().equals(viewerId))
                .findFirst()
                .map(TeamRating::getScores)
                .orElse(null);
        return new MatchTeamRatings.SideRatings(side, side == Side.A ? match.sideAName() : match.sideBName(),
                raterCount(ofSide),
                categories.stream().map(category -> RatingCalculator.categoryScore(category.code(), received)).toList(),
                given);
    }

    private static int raterCount(Collection<TeamRating> ratings) {
        return (int) ratings.stream().map(TeamRating::getRaterId).distinct().count();
    }

    private List<SportConfig.TeamCategory> categoriesOf(String sportCode) {
        return sports.findActive(sportCode)
                .orElseThrow(() -> new UnknownSportException(sportCode))
                .teamRatingCategories();
    }

    /** Every criterion of the sport, and nothing else. */
    private static void checkComplete(List<SportConfig.TeamCategory> categories, Set<String> given) {
        Set<String> expected = new LinkedHashSet<>();
        categories.forEach(category -> expected.add(category.code()));
        Set<String> unknown = new LinkedHashSet<>(given);
        unknown.removeAll(expected);
        if (!unknown.isEmpty()) {
            throw new IllegalArgumentException("Unknown criteria: " + unknown);
        }
        Set<String> missing = new LinkedHashSet<>(expected);
        missing.removeAll(given);
        if (!missing.isEmpty()) {
            throw new IllegalArgumentException("Missing criteria: " + missing);
        }
    }
}
