package com.packsport.match.internal.dev;

import com.packsport.match.internal.model.Match;
import com.packsport.match.internal.repository.MatchRepository;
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
 * <p>
 * #56: before them, an older season of {@value #ARCHIVE_WEEKS} weekly matches, scored and
 * validated long ago, never rated: Alice's badges show every level, with
 * {@link com.packsport.rating.internal.dev.DevRatingSeeder}'s rise of her rating (progress, peak).
 * Sixteen weeks in a row (platinum), a run of 7 wins (gold), 15 wins in all (silver), 22 matches
 * (bronze); the network badge is bronze too.
 */
@Component
@Profile("dev")
@Order(2)
class DevMatchSeeder implements ApplicationRunner {

    static final int PLAYERS_NEEDED = 12;

    /** The weeks of Alice's older season (#56), one match a week. */
    static final int ARCHIVE_WEEKS = 16;

    /**
     * Alice's results in her older season, oldest first: W won, L lost, D drawn. Its longest run of
     * wins is 7 and it has 12 wins.
     */
    static final String ARCHIVE_RESULTS = "WWLWWWWWWWLWDWLW";

    /** Days between the last match of the older season and today: three weeks before the next one. */
    private static final int ARCHIVE_END_DAYS = 121;

    private static final Logger log = LoggerFactory.getLogger(DevMatchSeeder.class);

    private final MatchService matchService;
    private final MatchRepository matches;
    private final PlayerDirectory playerDirectory;

    DevMatchSeeder(MatchService matchService, MatchRepository matches, PlayerDirectory playerDirectory) {
        this.matchService = matchService;
        this.matches = matches;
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

        archive(creator, players);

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

        log.info("Seeded {} demo matches", 7 + ARCHIVE_WEEKS);
    }

    /**
     * Alice's older season (#56): a match a week, she always on side A with four of the others in
     * turn. Each is validated two hours after it was played, as if long ago: its rating window
     * closed long ago too, so no one is asked to rate it and {@code DevRatingSeeder} skips it.
     */
    private void archive(UUID alice, List<UUID> players) {
        for (int week = 0; week < ARCHIVE_WEEKS; week++) {
            Instant playedAt = daysAgo(ARCHIVE_END_DAYS + 7 * (ARCHIVE_WEEKS - 1 - week));
            List<UUID> sideA = new ArrayList<>(List.of(alice));
            List<UUID> sideB = new ArrayList<>();
            for (int i = 1; i < 11; i++) {
                // Teammates turn week after week, so the side changes.
                ((i + week) % 2 == 0 ? sideA : sideB).add(players.get(i));
            }
            Score score = switch (ARCHIVE_RESULTS.charAt(week)) {
                case 'W' -> Score.of(4 + week % 3, 2 + week % 2);
                case 'L' -> Score.of(2, 4 + week % 2);
                default -> Score.of(3, 3);
            };
            Match match = matchService.createPickup(new CreatePickupMatch("FOOTBALL", playedAt,
                    ARCHIVE_PLACES.get(week % ARCHIVE_PLACES.size()), null, null, null, alice,
                    SideEntry.of(null, sideA), SideEntry.of(null, sideB)));
            matchService.recordScore(match.getId(), new RecordScore(alice, score));
            Match saved = matches.findById(match.getId()).orElseThrow();
            saved.validate(alice, playedAt.plus(Duration.ofHours(2)));
            matches.save(saved);
        }
    }

    private static final List<String> ARCHIVE_PLACES = List.of("Le Five Paris 19", "UrbanSoccer Lyon",
            "Soccer Park Villeurbanne", "Le Five Lyon Gerland");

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
