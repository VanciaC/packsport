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
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.IntStream;

/**
 * Fills an empty local database with demo 5v5 football matches between the first
 * twelve players. Runs at startup with the {@code dev} profile only, after the
 * account seeder.
 * <p>
 * Alice (the first player, the demo login) plays six scored matches over about three months, so
 * her progress curve and card history have a shape (#52): one before 1 September (last season),
 * two in the last 30 days. A seventh match, the latest, has no score yet.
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

        // The older matches, scored, before the three below: one last season (100 days ago),
        // then every few weeks. Varied results, so the record moves too.
        create(creator, daysAgo(100), "Le Five Paris 19",
                SideEntry.of(null, pick(players, 0, 2, 4, 6, 8)),
                SideEntry.of(null, pick(players, 1, 3, 5, 7, 9)),
                Score.of(2, 5));
        create(creator, daysAgo(70), "Le Five Lyon Gerland",
                SideEntry.of(null, pick(players, 0, 3, 5, 7, 9)),
                SideEntry.of(null, pick(players, 1, 2, 4, 6, 8)),
                Score.of(5, 4));
        create(creator, daysAgo(49), "Soccer Park Villeurbanne",
                SideEntry.of("Les Verts", pick(players, 0, 1, 6, 7, 10)),
                SideEntry.of(null, pick(players, 2, 3, 8, 9, 11)),
                Score.of(2, 3));
        create(creator, daysAgo(35), "UrbanSoccer Vénissieux",
                SideEntry.of(null, pick(players, 0, 4, 5, 10, 11)),
                SideEntry.of(null, pick(players, 1, 2, 3, 6, 7)),
                Score.of(6, 2));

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

        // #269: rating opens once the creator validates; the matches with a score are, after
        // their stats, so the rating demo has something to show.
        scored.forEach(match -> matchService.validate(match.getId(), creator));

        log.info("Seeded 7 demo matches");
    }

    /** The matches given a score, validated once all are seeded. */
    private final List<Match> scored = new ArrayList<>();

    private static Instant daysAgo(int days) {
        return Instant.now().truncatedTo(ChronoUnit.HOURS).minus(Duration.ofDays(days));
    }

    /** The creator also enters the score: they manage both sides unless one has a referent. */
    private Match create(UUID creator, Instant playedAt, String location, SideEntry sideA, SideEntry sideB, Score score) {
        // Format and substitutes left null: they come from the FOOTBALL configuration.
        Match match = matchService.createPickup(
                new CreatePickupMatch("FOOTBALL", playedAt, location, null, null, null, creator, sideA, sideB));
        if (score != null) {
            matchService.recordScore(match.getId(), new RecordScore(creator, score));
            scored.add(match);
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
