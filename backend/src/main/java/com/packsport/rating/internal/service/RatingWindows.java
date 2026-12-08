package com.packsport.rating.internal.service;

import com.packsport.match.MatchSummary;
import com.packsport.player.PlayerDirectory;
import com.packsport.player.PlayerProfile;
import com.packsport.rating.internal.model.PlayerRating;
import com.packsport.rating.internal.model.RatingClosure;
import com.packsport.rating.internal.model.RatingSkip;
import com.packsport.rating.internal.model.TeamRating;
import com.packsport.rating.internal.repository.PlayerRatingRepository;
import com.packsport.rating.internal.repository.RatingClosureRepository;
import com.packsport.rating.internal.repository.RatingSkipRepository;
import com.packsport.rating.internal.repository.TeamRatingRepository;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.HashMap;
import java.util.HashSet;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

/**
 * The rating window of a match ({@link RatingWindow}) with its early closure (#244): the one
 * place the services ask whether a match can still be rated, and when it closes. Ratings, skips,
 * team ratings and the man-of-the-match vote all close together.
 */
@Component
@Transactional(readOnly = true)
public class RatingWindows {

    private final RatingClosureRepository closures;
    private final PlayerRatingRepository ratings;
    private final RatingSkipRepository skips;
    private final TeamRatingRepository teamRatings;
    private final PlayerDirectory players;

    public RatingWindows(RatingClosureRepository closures, PlayerRatingRepository ratings, RatingSkipRepository skips,
            TeamRatingRepository teamRatings, PlayerDirectory players) {
        this.closures = closures;
        this.ratings = ratings;
        this.skips = skips;
        this.teamRatings = teamRatings;
        this.players = players;
    }

    /** When rating closes, early or at the end of the window; empty while there is no score. */
    public Optional<Instant> closesAt(MatchSummary match) {
        return RatingWindow.closesAt(match.scoreEnteredAt(), closedEarlyAt(match));
    }

    /** True from the moment the score is entered until the window ends or everyone has finished. */
    public boolean isOpen(MatchSummary match, Instant now) {
        return RatingWindow.isOpen(match.scoreEnteredAt(), closedEarlyAt(match), now);
    }

    /**
     * @throws RatingClosedException if the score is not entered yet, the window is over, or
     *                               everyone has finished
     */
    public void checkOpen(MatchSummary match, Instant now) {
        if (!match.hasScore()) {
            throw new RatingClosedException("Rating opens once the score is entered");
        }
        if (closedEarly(match)) {
            throw new RatingClosedException("Rating closed: every player of the match has finished");
        }
        if (!isOpen(match, now)) {
            throw new RatingClosedException("Rating closed " + RatingWindow.DURATION.toHours()
                    + " hours after the score was entered");
        }
    }

    /** True once the current window was closed early, because everyone had finished. */
    public boolean closedEarly(MatchSummary match) {
        return closedEarlyAt(match) != null;
    }

    /**
     * Closes rating when every player who can rate has finished ({@link EarlyClosure}). Called in
     * the transaction of a rating, a skip or a team rating, after it is saved: the queries below
     * flush it first, so they see it.
     *
     * @return true if rating is now closed
     */
    @Transactional(propagation = Propagation.MANDATORY)
    public boolean closeIfEveryoneFinished(MatchSummary match, Instant now) {
        if (!match.hasScore()) {
            return false;
        }
        Finishing finishing = finishing(match);
        if (finishing.raters().isEmpty() || !finishing.stillRating().isEmpty()) {
            return false;
        }
        closures.findById(match.id()).ifPresentOrElse(
                // Managed entity: Hibernate writes the change at commit.
                closure -> closure.closeAgain(match.scoreEnteredAt(), now),
                () -> closures.save(new RatingClosure(match.id(), match.scoreEnteredAt(), now)));
        return true;
    }

    /**
     * The players of the match who can rate and have not finished yet ({@link EarlyClosure}):
     * whom an early closure still waits for. Empty while there is no score.
     */
    public Set<UUID> stillRating(MatchSummary match) {
        return match.hasScore() ? finishing(match).stillRating() : Set.of();
    }

    /** Who can rate the match, and who of them has not finished yet. */
    private Finishing finishing(MatchSummary match) {
        Map<UUID, PlayerProfile> profiles = players.findProfiles(match.sides().keySet());
        Set<UUID> rateable = profiles.values().stream()
                .filter(profile -> !profile.deleted())
                .map(PlayerProfile::id)
                .collect(Collectors.toSet());
        Set<UUID> raters = profiles.values().stream()
                .filter(profile -> !profile.deleted() && !profile.guest())
                .map(PlayerProfile::id)
                .collect(Collectors.toSet());
        Map<UUID, Set<UUID>> handled = new HashMap<>();
        for (PlayerRating rating : ratings.findByMatchId(match.id())) {
            handled.computeIfAbsent(rating.getRaterId(), rater -> new HashSet<>()).add(rating.getRatedId());
        }
        for (RatingSkip skip : skips.findByMatchId(match.id())) {
            handled.computeIfAbsent(skip.getRaterId(), rater -> new HashSet<>()).add(skip.getSkippedId());
        }
        Set<UUID> sideRated = teamRatings.findByMatchId(match.id()).stream()
                .filter(rating -> match.sideOf(rating.getRaterId()).orElse(null) == rating.getSide())
                .map(TeamRating::getRaterId)
                .collect(Collectors.toSet());
        return new Finishing(raters,
                EarlyClosure.stillRating(match.sides(), raters, rateable, handled, sideRated));
    }

    /**
     * @param raters      the players who can rate: an account, not deleted
     * @param stillRating those of them who have not finished
     */
    private record Finishing(Set<UUID> raters, Set<UUID> stillRating) {
    }

    private Instant closedEarlyAt(MatchSummary match) {
        if (!match.hasScore()) {
            return null;
        }
        return closures.findById(match.id())
                .filter(closure -> closure.closes(match.scoreEnteredAt()))
                .map(RatingClosure::getClosedAt)
                .orElse(null);
    }
}
