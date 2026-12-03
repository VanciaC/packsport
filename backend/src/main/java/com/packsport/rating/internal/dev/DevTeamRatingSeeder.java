package com.packsport.rating.internal.dev;

import com.packsport.match.MatchDirectory;
import com.packsport.match.MatchSummary;
import com.packsport.player.PlayerDirectory;
import com.packsport.rating.internal.repository.TeamRatingRepository;
import com.packsport.rating.internal.service.RatingCalculator;
import com.packsport.rating.internal.service.RatingWindow;
import com.packsport.rating.internal.service.TeamRatingService;
import com.packsport.sport.Side;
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
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Random;
import java.util.UUID;

/**
 * Demo collective ratings for the {@code dev} profile (US-55): in every match open for rating,
 * each player with an account rates their own side, and one in two the other side too, so the
 * match pages show both sides' "Note d'équipe" with enough voters (RG-09). The winning side gets
 * a point more. A fixed seed keeps the demo the same on every reset.
 * <p>
 * After the player ratings (#244): once every player of a match has rated their side, rating closes
 * early, so each player rates the other side first and their own side last. The last call of a
 * match is the one that closes it, never one before a call still to come.
 */
@Component
@Profile("dev")
@Order(5)
class DevTeamRatingSeeder implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(DevTeamRatingSeeder.class);

    private final TeamRatingService teamRatings;
    private final TeamRatingRepository ratings;
    private final MatchDirectory matches;
    private final PlayerDirectory players;
    private final SportCatalog sports;

    DevTeamRatingSeeder(TeamRatingService teamRatings, TeamRatingRepository ratings, MatchDirectory matches,
            PlayerDirectory players, SportCatalog sports) {
        this.teamRatings = teamRatings;
        this.ratings = ratings;
        this.matches = matches;
        this.players = players;
        this.sports = sports;
    }

    @Override
    public void run(ApplicationArguments args) {
        if (ratings.count() > 0) {
            log.info("Team ratings already exist, demo team ratings not seeded");
            return;
        }
        Instant now = Instant.now();
        Random random = new Random(55);
        int count = 0;
        for (MatchSummary match : matches.findWithScore()) {
            if (!RatingWindow.isOpen(match.scoreEnteredAt(), now)) {
                continue;
            }
            List<String> codes = sports.findActive(match.sportCode()).orElseThrow().teamRatingCategories().stream()
                    .map(SportConfig.TeamCategory::code)
                    .toList();
            Side winner = winner(match);
            List<UUID> present = match.sides().keySet().stream().sorted().toList();
            for (int i = 0; i < present.size(); i++) {
                UUID rater = present.get(i);
                if (players.isGuest(rater)) {
                    continue;
                }
                Side mine = match.sideOf(rater).orElseThrow();
                if (i % 2 == 0) {
                    Side other = mine == Side.A ? Side.B : Side.A;
                    teamRatings.rate(match.id(), rater, other, scores(codes, other == winner, random));
                    count++;
                }
                teamRatings.rate(match.id(), rater, mine, scores(codes, mine == winner, random));
                count++;
            }
        }
        log.info("Seeded {} demo team ratings", count);
    }

    /** The side with more points over the periods; null for a draw. */
    private static Side winner(MatchSummary match) {
        int a = match.score().stream().mapToInt(period -> period.sideA()).sum();
        int b = match.score().stream().mapToInt(period -> period.sideB()).sum();
        return a == b ? null : a > b ? Side.A : Side.B;
    }

    /** 6.5 for a side that lost or drew, 7.5 for the winner, a point up or down by half points. */
    private static Map<String, Double> scores(List<String> codes, boolean won, Random random) {
        Map<String, Double> scores = new LinkedHashMap<>();
        for (String code : codes) {
            double value = (won ? 7.5 : 6.5) + (random.nextInt(5) - 2) * RatingCalculator.STEP;
            scores.put(code, Math.clamp(value, RatingCalculator.MIN_RATING, RatingCalculator.MAX_RATING));
        }
        return scores;
    }
}
