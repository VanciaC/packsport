package com.packsport.match.internal.dev;

import com.packsport.match.TeamRosters;
import com.packsport.match.internal.model.Match;
import com.packsport.match.internal.repository.MatchRepository;
import com.packsport.match.internal.service.CreatePickupMatch;
import com.packsport.match.internal.service.MatchService;
import com.packsport.match.internal.service.OpponentTeamService;
import com.packsport.match.internal.service.RecordScore;
import com.packsport.match.internal.service.ScoreContestService;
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
import java.util.List;
import java.util.UUID;

/**
 * #297, with the {@code dev} profile only: Alice recorded a 4-2 win against Farid's team, which
 * says it was 4-3. She finds the contest in "Mes matchs": she accepts, or proposes another score.
 * Unanswered for two days, the match is deleted, and seeded again at the next start.
 */
@Component
@Profile("dev")
@Order(8)
class DevScoreContestSeeder implements ApplicationRunner {

    static final String ALICE_SIDE = "Les potes d’Alice";

    private static final Logger log = LoggerFactory.getLogger(DevScoreContestSeeder.class);

    private final MatchService matches;
    private final OpponentTeamService opponents;
    private final ScoreContestService contests;
    private final MatchRepository repository;
    private final PlayerDirectory players;
    private final TeamRosters rosters;

    DevScoreContestSeeder(MatchService matches, OpponentTeamService opponents, ScoreContestService contests,
            MatchRepository repository, PlayerDirectory players, TeamRosters rosters) {
        this.matches = matches;
        this.opponents = opponents;
        this.contests = contests;
        this.repository = repository;
        this.players = players;
        this.rosters = rosters;
    }

    @Override
    public void run(ApplicationArguments args) {
        List<UUID> ids = players.findAllIds();
        if (ids.size() < 6) {
            return;
        }
        UUID alice = ids.get(0);
        UUID farid = ids.get(5);
        if (repository.existsBySideANameAndCreatedBy(ALICE_SIDE, alice)) {
            log.info("Demo score contest already seeded");
            return;
        }
        List<UUID> opponent = rosters.managedBy(farid).stream()
                .filter(team -> !rosters.isMember(team, alice))
                .toList();
        if (opponent.isEmpty()) {
            log.warn("Demo score contest not seeded: Farid manages no team");
            return;
        }
        Match match = matches.createByPlayer(new CreatePickupMatch("FOOTBALL",
                Instant.now().minus(Duration.ofHours(44)), "Le Five Paris 13", null, 5, null, alice,
                new SideEntry(ALICE_SIDE, List.of(alice), List.of("Nora", "Sami", "Jules", "Léa")),
                new SideEntry(null, List.of(), List.of(), null, opponent.getFirst()))).match();
        opponents.accept(match.getId(), farid, List.of(farid));
        matches.recordScore(match.getId(), new RecordScore(alice, Score.of(4, 2)));
        contests.contest(match.getId(), farid, Score.of(4, 3));
        log.info("Seeded a demo score contest for Alice");
    }
}
