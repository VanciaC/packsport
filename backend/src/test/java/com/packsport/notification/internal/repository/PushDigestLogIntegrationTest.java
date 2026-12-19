package com.packsport.notification.internal.repository;

import com.packsport.TestPlayers;
import com.packsport.TestcontainersConfiguration;
import com.packsport.account.internal.service.TokenService;
import com.packsport.player.PlayerDirectory;
import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.Instant;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

/** #382: a piece of news is claimed once per player, until it is purged or the account goes. */
@SpringBootTest
@Import(TestcontainersConfiguration.class)
@Transactional
class PushDigestLogIntegrationTest {

    private static final Instant NOW = Instant.parse("2026-12-19T18:00:00Z");

    @Autowired
    private PushDigestLog log;

    @Autowired
    private PlayerDirectory directory;

    @Autowired
    private TokenService tokens;

    /** The players are written before the plain SQL inserts that point to them. */
    @Autowired
    private EntityManager entityManager;

    @Test
    void claimsOncePerPlayer() {
        TestPlayers players = new TestPlayers(directory, tokens);
        UUID lea = UUID.fromString(players.create("Lea"));
        UUID hugo = UUID.fromString(players.create("Hugo"));
        entityManager.flush();

        assertThat(log.claim(lea, "card:42", NOW)).isTrue();
        assertThat(log.claim(lea, "card:42", NOW.plusSeconds(60))).isFalse();
        assertThat(log.claim(hugo, "card:42", NOW)).as("another player").isTrue();
    }

    @Test
    void purgesTheOldOnesAndForgetsAPlayer() {
        TestPlayers players = new TestPlayers(directory, tokens);
        UUID lea = UUID.fromString(players.create("Lea"));
        entityManager.flush();
        log.claim(lea, "old", NOW.minus(Duration.ofDays(100)));
        log.claim(lea, "recent", NOW);

        log.purge(NOW.minus(Duration.ofDays(90)));

        assertThat(log.claim(lea, "old", NOW)).as("purged: may be claimed again").isTrue();
        assertThat(log.claim(lea, "recent", NOW)).isFalse();

        log.forget(lea);

        assertThat(log.claim(lea, "recent", NOW)).isTrue();
    }
}
