package com.packsport.player.internal.repository;

import com.packsport.TestcontainersConfiguration;
import com.packsport.player.internal.model.Player;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest;
import org.springframework.boot.jdbc.test.autoconfigure.AutoConfigureTestDatabase;
import org.springframework.context.annotation.Import;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * Loads only the JPA slice (entities, repositories, Flyway) against a real Postgres 17
 * started by Testcontainers. Each test runs in a transaction that is rolled back.
 */
@DataJpaTest
@AutoConfigureTestDatabase(replace = AutoConfigureTestDatabase.Replace.NONE)
@Import(TestcontainersConfiguration.class)
class PlayerRepositoryTest {

    @Autowired
    private PlayerRepository players;

    @Test
    void savesAndLoadsPlayer() {
        Player saved = players.saveAndFlush(new Player("Zizou"));

        assertThat(saved.getId()).isNotNull();
        assertThat(players.findById(saved.getId()))
                .get()
                .extracting(Player::getDisplayName)
                .isEqualTo("Zizou");
    }
}
