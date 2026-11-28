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
        UUID existing = directory.registerWithAccount("Zizou", null).id();
        UUID unknown = UUID.randomUUID();

        assertThat(directory.findMissing(List.of(existing, unknown))).containsExactly(unknown);
    }

    @Test
    void nothingIsMissingWhenAllPlayersExist() {
        UUID first = directory.registerWithAccount("Zizou", null).id();
        UUID second = directory.registerWithAccount("Ronnie", null).id();

        assertThat(directory.findMissing(List.of(first, second))).isEmpty();
    }

    @Test
    void registersAPlayerWithATag() {
        PlayerProfile zizou = directory.registerWithAccount(" Zizou ", "Zinedine Zidane");

        assertThat(zizou.nickname()).isEqualTo("Zizou");
        assertThat(zizou.fullName()).isEqualTo("Zinedine Zidane");
        assertThat(zizou.tag()).matches("[A-Z0-9]{3}");
        assertThat(zizou.handle()).isEqualTo("Zizou#" + zizou.tag());
        assertThat(zizou.guest()).isFalse();
    }

    @Test
    void twoPlayersWithTheSameNicknameGetDifferentHandles() {
        PlayerProfile first = directory.registerWithAccount("Zizou", null);
        PlayerProfile second = directory.registerWithAccount("Zizou", null);

        assertThat(first.handle()).isNotEqualTo(second.handle());
    }

    @Test
    void registersGuestsAsPlayersWithoutAccount() {
        UUID guestId = directory.registerGuest("  Karim ");

        Player guest = players.findById(guestId).orElseThrow();
        assertThat(guest.isGuest()).isTrue();
        assertThat(guest.getDisplayName()).isEqualTo("Karim");
        assertThat(guest.getTag()).isNull();
    }

    @Test
    void findsAProfile() {
        PlayerProfile zizou = directory.registerWithAccount("Zizou", null);

        assertThat(directory.findProfile(zizou.id())).contains(zizou);
        assertThat(directory.findProfile(UUID.randomUUID())).isEmpty();
    }

    @Test
    void acceptsEmptyInput() {
        assertThat(directory.findMissing(List.of())).isEmpty();
    }

    @Test
    void listsAllIdsOldestFirst() {
        UUID first = directory.registerWithAccount("Zizou", null).id();
        UUID second = directory.registerWithAccount("Ronnie", null).id();

        // Other test classes may have committed players before: only the end of the list is ours.
        assertThat(directory.findAllIds()).endsWith(first, second);
    }
}
