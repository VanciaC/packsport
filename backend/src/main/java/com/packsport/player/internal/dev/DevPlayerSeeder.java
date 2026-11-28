package com.packsport.player.internal.dev;

import com.packsport.player.internal.service.PlayerService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

import java.util.List;

/**
 * Fills an empty local database with demo players. Runs at startup with the
 * {@code dev} profile only, before the other modules' seeders that need players.
 */
@Component
@Profile("dev")
@Order(1)
class DevPlayerSeeder implements ApplicationRunner {

    static final List<String> NAMES = List.of(
            "Alice", "Bob", "Chloe", "David", "Emma", "Farid",
            "Gabriel", "Hugo", "Ines", "Jules", "Karim", "Lea");

    private static final Logger log = LoggerFactory.getLogger(DevPlayerSeeder.class);

    private final PlayerService playerService;

    DevPlayerSeeder(PlayerService playerService) {
        this.playerService = playerService;
    }

    @Override
    public void run(ApplicationArguments args) {
        if (playerService.count() > 0) {
            log.info("Players already exist, demo players not seeded");
            return;
        }
        NAMES.forEach(playerService::register);
        log.info("Seeded {} demo players", NAMES.size());
    }
}
