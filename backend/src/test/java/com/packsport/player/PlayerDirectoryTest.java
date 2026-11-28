package com.packsport.player;

import com.packsport.TestcontainersConfiguration;
import com.packsport.player.internal.model.Player;
import com.packsport.player.internal.repository.PlayerRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest
@Import(TestcontainersConfiguration.class)
@Transactional
class PlayerDirectoryTest {

    @Autowired
    private PlayerDirectory directory;

    @Autowired
    private PlayerRepository players;

    @Test
    void returnsOnlyIdsThatMatchNoPlayer() {
        UUID existing = players.save(new Player("Zizou")).getId();
        UUID unknown = UUID.randomUUID();

        assertThat(directory.findMissing(List.of(existing, unknown))).containsExactly(unknown);
    }

    @Test
    void nothingIsMissingWhenAllPlayersExist() {
        UUID first = players.save(new Player("Zizou")).getId();
        UUID second = players.save(new Player("Ronnie")).getId();

        assertThat(directory.findMissing(List.of(first, second))).isEmpty();
    }

    @Test
    void registersGuestsAsPlayersWithoutAccount() {
        UUID guestId = directory.registerGuest("  Karim ");

        Player guest = players.findById(guestId).orElseThrow();
        assertThat(guest.isGuest()).isTrue();
        assertThat(guest.getDisplayName()).isEqualTo("Karim");
    }

    @Test
    void acceptsEmptyInput() {
        assertThat(directory.findMissing(List.of())).isEmpty();
    }

    @Test
    void listsAllIdsOldestFirst() {
        UUID first = players.save(new Player("Zizou")).getId();
        UUID second = players.save(new Player("Ronnie")).getId();

        // Other test classes may have committed players before: only the end of the list is ours.
        assertThat(directory.findAllIds()).endsWith(first, second);
    }
}
