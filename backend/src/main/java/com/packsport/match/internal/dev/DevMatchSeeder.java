package com.packsport.match.internal.dev;

import com.packsport.match.internal.model.Match;
import com.packsport.match.internal.service.CreatePickupMatch;
import com.packsport.match.internal.service.MatchService;
import com.packsport.match.internal.service.RecordPlayerStats;
import com.packsport.match.internal.service.RecordScore;
import com.packsport.match.internal.service.SideEntry;
import com.packsport.player.PlayerDirectory;
import com.packsport.sport.Score;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

import java.time.Duration;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.IntStream;

/**
 * Fills an empty local database with demo 5v5 football matches between the first
 * twelve players. Runs at startup with the {@code dev} profile only, after the
 * account seeder.
 */
@Component
@Profile("dev")
@Order(2)
class DevMatchSeeder implements ApplicationRunner {

    static final int PLAYERS_NEEDED = 12;

    private static final Logger log = LoggerFactory.getLogger(DevMatchSeeder.class);

    private final MatchService matchService;
    private final PlayerDirectory playerDirectory;

    DevMatchSeeder(MatchService matchService, PlayerDirectory playerDirectory) {
        this.matchService = matchService;
        this.playerDirectory = playerDirectory;
    }

    @Override
    public void run(ApplicationArguments args) {
        if (matchService.count() > 0) {
            log.info("Matches already exist, demo matches not seeded");
            return;
        }
        List<UUID> players = playerDirectory.findAllIds();
        if (players.size() < PLAYERS_NEEDED) {
            log.warn("Demo matches need {} players, found {}: not seeded. Run `make db-reset` for a clean demo",
                    PLAYERS_NEEDED, players.size());
            return;
        }

        Instant lastWeek = Instant.now().truncatedTo(ChronoUnit.HOURS).minus(Duration.ofDays(7));

        UUID creator = players.getFirst();

        // Full sides, no substitutes. Created by player 0, who manages side A; player 5
        // is the referent of side B. Score 4-2 and the goals of both sides.
        UUID referentB = players.get(5);
        Match first = create(creator, lastWeek.minus(Duration.ofDays(14)), "Le Five Paris 13",
                SideEntry.of(null, pick(players, 0, 1, 2, 3, 4)),
                new SideEntry(null, pick(players, 5, 6, 7, 8, 9), List.of(), referentB),
                Score.of(4, 2));
        stats(first, players.get(0), creator, Map.of("GOALS", 2, "ASSISTS", 1));
        stats(first, players.get(1), creator, Map.of("GOALS", 1));
        stats(first, players.get(2), creator, Map.of("GOALS", 1, "ASSISTS", 2));
        stats(first, players.get(6), referentB, Map.of("GOALS", 2));
        // Mixed sides, one substitute each. A draw.
        create(creator, lastWeek.minus(Duration.ofDays(7)), "UrbanSoccer Lyon",
                SideEntry.of("Les Bleus", pick(players, 0, 2, 4, 6, 8, 10)),
                SideEntry.of("Les Rouges", pick(players, 1, 3, 5, 7, 9, 11)),
                Score.of(3, 3));
        // Newer players against the first ones, completed by two guests without the app.
        // No score yet, so the demo also shows a match waiting for it.
        create(creator, lastWeek, null,
                SideEntry.of(null, pick(players, 7, 8, 9, 10, 11)),
                new SideEntry(null, pick(players, 0, 1, 2), List.of("Max", "Sam")),
                null);

        log.info("Seeded 3 demo matches");
    }

    /** The creator also enters the score: they manage both sides unless one has a referent. */
    private Match create(UUID creator, Instant playedAt, String location, SideEntry sideA, SideEntry sideB, Score score) {
        // Format and substitutes left null: they come from the FOOTBALL configuration.
        Match match = matchService.createPickup(
                new CreatePickupMatch("FOOTBALL", playedAt, location, null, null, creator, sideA, sideB));
        if (score != null) {
            matchService.recordScore(match.getId(), new RecordScore(creator, score));
        }
        return match;
    }

    private void stats(Match match, UUID playerId, UUID enteredBy, Map<String, Integer> stats) {
        matchService.recordPlayerStats(match.getId(), playerId, new RecordPlayerStats(enteredBy, stats));
    }

    private static List<UUID> pick(List<UUID> players, int... indexes) {
        return IntStream.of(indexes).mapToObj(players::get).toList();
    }
}
