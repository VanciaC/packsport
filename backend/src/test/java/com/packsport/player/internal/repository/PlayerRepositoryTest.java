package com.packsport.player.internal.repository;

import com.packsport.TestcontainersConfiguration;
import com.packsport.player.internal.model.Player;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest;
import org.springframework.boot.jdbc.test.autoconfigure.AutoConfigureTestDatabase;
import org.springframework.context.annotation.Import;
import org.springframework.dao.DataIntegrityViolationException;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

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
        Player saved = players.saveAndFlush(Player.withAccount("Zizou", "Zinedine Zidane", "K7Q"));

        assertThat(players.findById(saved.getId())).get().satisfies(player -> {
            assertThat(player.getHandle()).isEqualTo("Zizou#K7Q");
            assertThat(player.getFullName()).isEqualTo("Zinedine Zidane");
        });
    }

    @Test
    void findsATakenHandleWhateverTheCase() {
        players.saveAndFlush(Player.withAccount("Zizou", null, "K7Q"));

        assertThat(players.existsByHandle("zIZOU", "K7Q")).isTrue();
        assertThat(players.existsByHandle("Zizou", "K7R")).isFalse();
        assertThat(players.existsByHandle("Ronnie", "K7Q")).isFalse();
    }

    @Test
    void realNameCountsAsTheHandleWithoutNickname() {
        players.saveAndFlush(Player.withAccount(null, "Karim Benali", "X2P"));

        assertThat(players.existsByHandle("karim benali", "X2P")).isTrue();
    }

    @Test
    void twoPlayersMayShareANicknameWithDifferentTags() {
        players.saveAndFlush(Player.withAccount("Zizou", null, "K7Q"));
        players.saveAndFlush(Player.withAccount("Zizou", null, "M4R"));

        assertThat(players.count()).isGreaterThanOrEqualTo(2);
    }

    @Test
    void databaseRefusesTheSameHandleTwice() {
        players.saveAndFlush(Player.withAccount("Zizou", null, "K7Q"));

        assertThatThrownBy(() -> players.saveAndFlush(Player.withAccount("ZIZOU", null, "K7Q")))
                .isInstanceOf(DataIntegrityViolationException.class);
    }

    @Test
    void guestsMayShareAName() {
        players.saveAndFlush(Player.guest("Karim"));
        players.saveAndFlush(Player.guest("Karim"));

        assertThat(players.count()).isGreaterThanOrEqualTo(2);
    }
}
