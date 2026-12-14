package com.packsport.rating.internal.dev;

import com.packsport.match.MatchDirectory;
import com.packsport.match.MatchSummary;
import com.packsport.player.PlayerDirectory;
import com.packsport.rating.internal.repository.PlayerRatingRepository;
import com.packsport.rating.internal.service.RatingCalculator;
import com.packsport.rating.internal.service.RatingService;
import com.packsport.rating.internal.service.RatingWindow;
import com.packsport.sport.SportCatalog;
import com.packsport.sport.SportConfig;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

import java.time.Instant;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Random;
import java.util.UUID;

/**
 * Demo ratings for the {@code dev} profile, so player cards are filled from the start:
 * in every match with a score, each player with an account rates every other player,
 * teammates and opponents. Runs after the match seeder, whose scores open the rating window.
 * <p>
 * Except the second player (Bob) in the latest match: he has not rated it yet, so the demo shows
 * a match to rate and a card whose latest match is still locked (RG-04). Alice, the demo login,
 * rates everything: {@link DevCardViewSeeder} leaves her a new card to discover.
 * <p>
 * One player in three signs their ratings (US-58), so the match cards show "Hugo t'a donné 7.5";
 * with eleven raters per match, at least two stay anonymous (RG-05).
 * <p>
 * Each player gets a level from their position in the player list, and each rating
 * varies around it by one point at most. On top of it, the matches oldest to latest move the
 * level ({@link #FORM}: rising with a dip) and each category a little apart, so the progress
 * curves have a shape (#52). A fixed seed keeps the demo the same on every reset.
 * <p>
 * #56: Alice, the demo login, follows her own curve ({@link #ALICE_FORM}), without the random
 * part: a big jump halfway, so her progress badge reaches its last level (legend) and her peak
 * the one before (diamond) once her latest card is revealed.
 */
@Component
@Profile("dev")
@Order(4)
class DevRatingSeeder implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(DevRatingSeeder.class);

    /**
     * Points added to every level, match after match from the oldest: a rise with a dip in the
     * middle. Half points, like the sliders; past the end, the last value.
     */
    static final double[] FORM = {-1.5, -1.0, -0.5, -1.0, 0.5, 1.0};

    /**
     * Alice's points over her level (4), match after match (#56): about 3.3 on her first three
     * matches, 8.2 on her last three. A rise of 4.8 (progress, legend from 4.0) and a peak of 8.2
     * (diamond from 8.0, legend from 8.5).
     */
    static final double[] ALICE_FORM = {-1.0, -0.5, -0.5, 4.0, 4.0, 4.5};

    private final RatingService ratingService;
    private final PlayerRatingRepository ratings;
    private final MatchDirectory matches;
    private final PlayerDirectory players;
    private final SportCatalog sports;

    DevRatingSeeder(RatingService ratingService, PlayerRatingRepository ratings, MatchDirectory matches,
                    PlayerDirectory players, SportCatalog sports) {
        this.ratingService = ratingService;
        this.ratings = ratings;
        this.matches = matches;
        this.players = players;
        this.sports = sports;
    }

    @Override
    public void run(ApplicationArguments args) {
        if (ratings.count() > 0) {
            log.info("Ratings already exist, demo ratings not seeded");
            return;
        }
        // An older demo database has scores entered more than 72 hours ago: rating is closed there.
        Instant now = Instant.now();
        List<MatchSummary> scored = matches.findWithScore().stream()
                .filter(match -> RatingWindow.isOpen(match.ratingOpensAt(), now))
                .toList();
        if (scored.isEmpty()) {
            log.warn("No match open for rating: demo ratings not seeded. Run `make db-reset` for a clean demo");
            return;
        }
        List<UUID> allPlayers = players.findAllIds();
        UUID notRatedYet = allPlayers.get(1);
        UUID latest = scored.stream().max(Comparator.comparing(MatchSummary::playedAt)).orElseThrow().id();
        Random random = new Random(42);
        int count = 0;
        // findWithScore is oldest first: the index is the match's place in the form.
        for (int index = 0; index < scored.size(); index++) {
            MatchSummary match = scored.get(index);
            double form = FORM[Math.min(index, FORM.length - 1)];
            List<String> codes = sports.findActive(match.sportCode()).orElseThrow().ratingCategories().stream()
                    .map(SportConfig.Category::code)
                    .toList();
            List<UUID> present = match.sides().keySet().stream().sorted().toList();
            for (UUID rater : present) {
                if (players.isGuest(rater) || (rater.equals(notRatedYet) && match.id().equals(latest))) {
                    continue;
                }
                for (UUID rated : present) {
                    if (!rated.equals(rater)) {
                        boolean alice = rated.equals(allPlayers.getFirst());
                        double target = level(allPlayers, rated)
                                + (alice ? ALICE_FORM[Math.min(index, ALICE_FORM.length - 1)] : form);
                        ratingService.rate(match.id(), rater, rated, scores(codes, target, index, random, !alice),
                                allPlayers.indexOf(rater) % 3 == 2);
                        count++;
                    }
                }
            }
        }
        log.info("Seeded {} demo ratings in {} matches", count, scored.size());
    }

    /** From 4 for the first player to 9, so the demo shows weak and strong cards. */
    private static int level(List<UUID> allPlayers, UUID playerId) {
        int index = Math.max(0, allPlayers.indexOf(playerId));
        return 4 + index % 6;
    }

    /** {@code spread}: each rating varies at random around the level; without it, only the category does. */
    private static Map<String, Double> scores(List<String> codes, double level, int matchIndex, Random random,
                                              boolean spread) {
        Map<String, Double> scores = new LinkedHashMap<>();
        for (int i = 0; i < codes.size(); i++) {
            String code = codes.get(i);
            // Each category half a point above or below, turning with the matches: their curves differ.
            double category = ((matchIndex + i) % 3 - 1) * RatingCalculator.STEP;
            // Then level - 1 to level + 1 by half points, like the apps' sliders.
            // Drawn even without spread, so the other players' ratings stay the same as before.
            int noise = random.nextInt(5) - 2;
            double value = level + category + (spread ? noise * RatingCalculator.STEP : 0);
            scores.put(code, Math.clamp(value, RatingCalculator.MIN_RATING, RatingCalculator.MAX_RATING));
        }
        return scores;
    }
}
