package com.packsport.match.internal.dev;

import com.packsport.match.TeamRosters;
import com.packsport.match.internal.repository.MatchRepository;
import com.packsport.match.internal.service.CreatePickupMatch;
import com.packsport.match.internal.service.MatchService;
import com.packsport.match.internal.service.SideEntry;
import com.packsport.player.PlayerDirectory;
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
 * #270, with the {@code dev} profile only: Farid recorded yesterday's match of his mates against
 * Les Bleus du mercredi, picked by their code. Alice, their captain and the demo login, finds the
 * request under "À traiter": she ticks who played, or declines. After the team seeder.
 */
@Component
@Profile("dev")
@Order(7)
class DevOpponentRequestSeeder implements ApplicationRunner {

    static final String FARID_SIDE = "Les potes de Farid";

    private static final Logger log = LoggerFactory.getLogger(DevOpponentRequestSeeder.class);

    private final MatchService matches;
    private final MatchRepository repository;
    private final PlayerDirectory players;
    private final TeamRosters rosters;

    DevOpponentRequestSeeder(MatchService matches, MatchRepository repository, PlayerDirectory players,
                             TeamRosters rosters) {
        this.matches = matches;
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
        if (repository.existsBySideANameAndCreatedBy(FARID_SIDE, farid)) {
            log.info("Demo opponent request already seeded");
            return;
        }
        List<UUID> bleus = rosters.managedBy(alice).stream()
                .filter(team -> rosters.find(team).filter(found -> !found.memberIds().contains(farid)).isPresent())
                .toList();
        if (bleus.isEmpty()) {
            log.warn("Demo opponent request not seeded: Alice manages no team");
            return;
        }
        matches.createByPlayer(new CreatePickupMatch("FOOTBALL", Instant.now().minus(Duration.ofHours(20)),
                "Le Five Paris 13", null, 5, null, farid,
                new SideEntry(FARID_SIDE, List.of(farid), List.of("Momo", "Karim", "Lucas", "Hugo")),
                new SideEntry(null, List.of(), List.of(), null, bleus.getFirst())));
        log.info("Seeded a demo opponent request for Les Bleus");
    }
}
