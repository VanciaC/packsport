package com.packsport.match.internal.service;

import com.packsport.TestcontainersConfiguration;
import com.packsport.player.PlayerDirectory;
import com.packsport.player.internal.service.PlayerService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;

import java.time.Instant;
import java.util.List;
import java.util.UUID;
import java.util.stream.IntStream;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/**
 * Not {@code @Transactional} on purpose: the service's own transaction must commit
 * or roll back for real, as in production.
 */
@SpringBootTest
@Import(TestcontainersConfiguration.class)
class MatchServiceTest {

    @Autowired
    private MatchService matchService;

    @Autowired
    private PlayerDirectory playerDirectory;

    // Test-only shortcut to create a player with an account; main code goes through PlayerDirectory.
    @Autowired
    private PlayerService playerService;

    @Test
    void rejectedMatchDoesNotKeepItsGuests() {
        UUID creator = playerService.register("Organiser").getId();
        List<UUID> sideA = IntStream.range(0, 5).mapToObj(i -> playerDirectory.registerGuest("Regular " + i)).toList();
        int playersBefore = playerDirectory.findAllIds().size();

        // Side B is one player short: the match is rejected after the guests were saved.
        CreatePickupMatch tooShort = new CreatePickupMatch("FOOTBALL", Instant.parse("2026-11-26T19:00:00Z"),
                null, null, null, creator,
                SideEntry.of(null, sideA),
                new SideEntry(null, List.of(), List.of("Karim", "Max", "Sam", "Leo")));

        assertThatThrownBy(() -> matchService.createPickup(tooShort))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("at least 5 needed");
        assertThat(playerDirectory.findAllIds()).hasSize(playersBefore);
    }
}
