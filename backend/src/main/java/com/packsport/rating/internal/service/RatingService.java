package com.packsport.rating.internal.service;

import com.packsport.match.MatchDirectory;
import com.packsport.match.MatchSummary;
import com.packsport.player.PlayerDirectory;
import com.packsport.player.PlayerProfile;
import com.packsport.rating.internal.model.PlayerRating;
import com.packsport.rating.internal.model.RatingSkip;
import com.packsport.rating.internal.repository.PlayerRatingRepository;
import com.packsport.rating.internal.repository.RatingSkipRepository;
import com.packsport.sport.Side;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Stream;

@Service
@Transactional(readOnly = true)
public class RatingService {

    private final PlayerRatingRepository ratings;
    private final MatchDirectory matches;
    private final RatingCategories categories;
    private final PlayerDirectory players;
    private final RatingSkipRepository skips;
    private final RatingWindows windows;
    private final PlayerCardService cards;

    public RatingService(
            PlayerRatingRepository ratings, MatchDirectory matches, RatingCategories categories,
            PlayerDirectory players, RatingSkipRepository skips, RatingWindows windows, PlayerCardService cards) {
        this.ratings = ratings;
        this.cards = cards;
        this.windows = windows;
        this.skips = skips;
        this.matches = matches;
        this.categories = categories;
        this.players = players;
    }

    /**
     * Rates a teammate or an opponent after a match (US-20), or replaces the rating
     * already sent while rating is open. Every active category of the sport needs a
     * value, fair play included (rated apart from the radar, but in the same form).
     *
     * @param scores value per category code, 1 to 10 by half points
     * @return the saved rating, or empty if no match has this id
     * @throws IllegalArgumentException if a player did not attend (RG-01), the rater is a guest,
     *                                  the rater rates themselves (RG-03), a category is unknown
     *                                  or missing, or a value is outside the scale (RG-06)
     * @throws RatingClosedException    if the score is not entered yet or the window is over
     */
    @Transactional
    public Optional<PlayerRating> rate(UUID matchId, UUID raterId, UUID ratedId, Map<String, Double> scores) {
        return rate(matchId, raterId, ratedId, scores, null);
    }

    /**
     * Like {@link #rate(UUID, UUID, UUID, Map)}, and signs the rating or not (US-58).
     *
     * @param signed true to sign, false for anonymous; null keeps the choice already made
     *               (anonymous for a new rating)
     */
    @Transactional
    public Optional<PlayerRating> rate(UUID matchId, UUID raterId, UUID ratedId, Map<String, Double> scores,
            Boolean signed) {
        return matches.findSummary(matchId).map(match -> {
            checkCanRate(match, raterId, ratedId);
            Instant now = Instant.now();
            checkOpen(match, now);
            categories.checkComplete(match.sportCode(), scores.keySet());
            // Rating a player skipped before (US-21) takes the skip back.
            skips.deleteById(new RatingSkip.Key(matchId, raterId, ratedId));

            // Like Laravel's updateOrCreate, with the entity's rules applied on both paths.
            PlayerRating rating = ratings.findByMatchIdAndRaterIdAndRatedId(matchId, raterId, ratedId)
                    .map(existing -> {
                        // Managed entity: Hibernate writes the change at commit, no save() needed.
                        existing.replaceScores(scores, now);
                        return existing;
                    })
                    .orElseGet(() -> ratings.save(new PlayerRating(matchId, match.sportCode(), raterId, ratedId, scores, now)));
            if (signed != null) {
                rating.sign(signed, now);
            }
            windows.closeIfEveryoneFinished(match, now);
            return rating;
        });
    }

    /**
     * "Pas assez vu" (US-21): the player did not see enough of a teammate or an opponent to rate
     * them. That player gets no rating from them, so a rating already sent is withdrawn, and no
     * longer counts as left to rate. No penalty: a skip is not a rating and weighs on nothing.
     * Skipping twice changes nothing; rating the player later takes the skip back.
     *
     * @return the skip, or empty if no match has this id
     * @throws IllegalArgumentException same rules as {@link #rate}: attended, not a guest, not oneself
     * @throws RatingClosedException    if the score is not entered yet or the window is over
     */
    @Transactional
    public Optional<RatingSkip> skip(UUID matchId, UUID raterId, UUID skippedId) {
        return matches.findSummary(matchId).map(match -> {
            checkCanRate(match, raterId, skippedId);
            Instant now = Instant.now();
            checkOpen(match, now);
            ratings.findByMatchIdAndRaterIdAndRatedId(matchId, raterId, skippedId).ifPresent(ratings::delete);
            RatingSkip skip = skips.findById(new RatingSkip.Key(matchId, raterId, skippedId))
                    .orElseGet(() -> skips.save(new RatingSkip(matchId, raterId, skippedId, now)));
            windows.closeIfEveryoneFinished(match, now);
            return skip;
        });
    }

    /**
     * What a player rated in a match, so the app can show who is left and prefill a change.
     *
     * @return empty if no match has this id
     */
    public Optional<GivenRatings> findGiven(UUID matchId, UUID raterId) {
        return matches.findSummary(matchId).map(match -> new GivenRatings(
                windows.closesAt(match).orElse(null),
                windows.isOpen(match, Instant.now()),
                ratings.findByMatchIdAndRaterIdOrderByUpdatedAt(matchId, raterId)));
    }

    /**
     * The matches the player can still rate, latest played first, each with their teammates
     * and what the player already gave them, then the opponents, whom rating is optional (RG-02,
     * US-22).
     */
    public List<MatchToRate> findToRate(UUID raterId) {
        Instant now = Instant.now();
        return matches.findAttendedRatingOpenedAfter(raterId, now.minus(RatingWindow.DURATION)).stream()
                // The query already keeps open windows; this keeps the rule in one place.
                .filter(match -> windows.isOpen(match, now))
                .map(match -> toRate(match, raterId))
                .toList();
    }

    private MatchToRate toRate(MatchSummary match, UUID raterId) {
        Side side = match.sideOf(raterId).orElseThrow();
        Map<UUID, PlayerRating> given = ratings.findByMatchIdAndRaterIdOrderByUpdatedAt(match.id(), raterId)
                .stream()
                .collect(Collectors.toMap(PlayerRating::getRatedId, rating -> rating));
        Set<UUID> skipped = skips.findByMatchIdAndRaterId(match.id(), raterId).stream()
                .map(RatingSkip::getSkippedId)
                .collect(Collectors.toSet());
        Side otherSide = side == Side.A ? Side.B : Side.A;
        Set<UUID> stillRating = windows.stillRating(match);
        boolean finished = !stillRating.contains(raterId);
        Map<UUID, Map<String, Integer>> stats = matches.statsOf(match.id());
        return new MatchToRate(
                match, side, windows.closesAt(match).orElseThrow(),
                rateable(match, match.playersOf(side), raterId, given, skipped, stats),
                rateable(match, match.playersOf(otherSide), raterId, given, skipped, stats),
                stillRating.size() - (finished ? 0 : 1), finished);
    }

    /**
     * The players of one side but the rater, by display name, with what the rater did about them,
     * their card values and their stats in the match (#374, the express rating).
     */
    private List<MatchToRate.RateablePlayer> rateable(MatchSummary match,
            List<UUID> playerIds, UUID raterId, Map<UUID, PlayerRating> given, Set<UUID> skipped,
            Map<UUID, Map<String, Integer>> stats) {
        return playerIds.stream()
                .filter(playerId -> !playerId.equals(raterId))
                .flatMap(playerId -> players.findProfile(playerId).stream())
                // US-06: a player who deleted their account has no card: no one rates them any more.
                .filter(profile -> !profile.deleted())
                .sorted(Comparator.comparing(PlayerProfile::displayName, String.CASE_INSENSITIVE_ORDER))
                .map(profile -> {
                    PlayerRating rating = given.get(profile.id());
                    return new MatchToRate.RateablePlayer(profile, rating == null ? null : rating.getScores(),
                            rating != null && rating.isSigned(), skipped.contains(profile.id()),
                            usual(profile.id(), match.sportCode()), stats.get(profile.id()));
                })
                .toList();
    }

    /**
     * #374: what the card shows of a player, all time, by category code: the categories the card
     * hides (under three raters, RG-09) are left out, fair play included when shown. It is the
     * card any logged-in player can open, so it reveals nothing new; a match still locked for the
     * player (RG-04) is not in it.
     */
    private Map<String, Double> usual(UUID playerId, String sportCode) {
        return cards.card(playerId, sportCode)
                .map(card -> {
                    Map<String, Double> values = new LinkedHashMap<>();
                    Stream.concat(card.categories().stream(), Stream.ofNullable(card.fairPlay()))
                            .filter(PlayerCard.Line::isShown)
                            .forEach(line -> values.put(line.code(), line.value().getAsDouble()));
                    return values;
                })
                .orElse(new LinkedHashMap<>());
    }

    /** Who may rate or skip whom; the window is checked apart. */
    private void checkCanRate(MatchSummary match, UUID raterId, UUID ratedId) {
        // RG-01: only players who attended rate and are rated.
        if (!match.attended(raterId)) {
            throw new IllegalArgumentException("Only players who attended the match can rate it");
        }
        // Guests have no account, so they can't call the API; checked anyway, it's a business rule.
        if (players.isGuest(raterId)) {
            throw new IllegalArgumentException("A guest cannot rate");
        }
        if (!match.attended(ratedId)) {
            throw new IllegalArgumentException("Player " + ratedId + " did not attend this match");
        }
        if (players.isDeleted(ratedId)) {
            throw new IllegalArgumentException("This player deleted their account");
        }
    }

    private void checkOpen(MatchSummary match, Instant now) {
        windows.checkOpen(match, now);
    }
}
