package com.packsport.player.internal.model;

import com.packsport.player.Sex;
import com.packsport.player.SexAlreadySetException;
import com.packsport.player.StrongFoot;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

import java.time.Instant;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatExceptionOfType;
import static org.assertj.core.api.Assertions.assertThatIllegalArgumentException;
import static org.assertj.core.api.Assertions.assertThatIllegalStateException;

/** Plain unit tests: no Spring, no database. */
class PlayerTest {

    @Test
    void nicknameIsShownWithTheTag() {
        Player player = Player.withAccount("  Zizou  ", "Zinedine Zidane", "K7Q");

        assertThat(player.getNickname()).isEqualTo("Zizou");
        assertThat(player.getFullName()).isEqualTo("Zinedine Zidane");
        assertThat(player.getDisplayName()).isEqualTo("Zizou");
        assertThat(player.getHandle()).isEqualTo("Zizou#K7Q");
        assertThat(player.isGuest()).isFalse();
        assertThat(player.getCreatedAt()).isNotNull();
    }

    @Test
    void realNameIsShownWhenThereIsNoNickname() {
        Player player = Player.withAccount("  ", "Karim Benali", "X2P");

        assertThat(player.getNickname()).isNull();
        assertThat(player.getDisplayName()).isEqualTo("Karim Benali");
        assertThat(player.getHandle()).isEqualTo("Karim Benali#X2P");
    }

    @Test
    void nicknameAloneIsEnough() {
        Player player = Player.withAccount("Zizou", null, "K7Q");

        assertThat(player.getFullName()).isNull();
        assertThat(player.getDisplayName()).isEqualTo("Zizou");
    }

    @Test
    void nicknameOrNameIsRequired() {
        assertThatIllegalArgumentException()
                .isThrownBy(() -> Player.withAccount(" ", null, "K7Q"))
                .withMessageContaining("nickname or a name");
    }

    @Test
    void rejectsTooLongNames() {
        assertThatIllegalArgumentException()
                .isThrownBy(() -> Player.withAccount("a".repeat(Player.NICKNAME_MAX_LENGTH + 1), null, "K7Q"));
        assertThatIllegalArgumentException()
                .isThrownBy(() -> Player.withAccount(null, "a".repeat(Player.FULL_NAME_MAX_LENGTH + 1), "K7Q"));
    }

    @ParameterizedTest
    @ValueSource(strings = {"", "K7", "K7QQ", "k7q", "K-Q"})
    void tagIsThreeCapitalLettersOrDigits(String tag) {
        assertThatIllegalArgumentException().isThrownBy(() -> Player.withAccount("Zizou", null, tag));
    }

    @Test
    void accountNeedsATag() {
        assertThatIllegalArgumentException().isThrownBy(() -> Player.withAccount("Zizou", null, null));
    }

    @Test
    void guestHasANameAndNoTag() {
        Player guest = Player.guest(" Karim ");

        assertThat(guest.isGuest()).isTrue();
        assertThat(guest.getFullName()).isEqualTo("Karim");
        assertThat(guest.getTag()).isNull();
        assertThat(guest.getHandle()).isEqualTo("Karim");
    }

    @Test
    void sexIsNotDefinedAtFirst() {
        assertThat(Player.withAccount("Zizou", null, "K7Q").getSex()).isNull();
    }

    @Test
    void sexIsSetOnceAndNeverChanges() {
        Player player = Player.withAccount("Lea", null, "K7Q");

        player.declareSex(Sex.WOMAN);
        // The same value again (a retried request) changes nothing.
        player.declareSex(Sex.WOMAN);

        assertThat(player.getSex()).isEqualTo(Sex.WOMAN);
        assertThatExceptionOfType(SexAlreadySetException.class).isThrownBy(() -> player.declareSex(Sex.MAN));
        assertThat(player.getSex()).isEqualTo(Sex.WOMAN);
    }

    @Test
    void notDefinedIsNotAChoice() {
        assertThatIllegalArgumentException()
                .isThrownBy(() -> Player.withAccount("Zizou", null, "K7Q").declareSex(null));
    }

    @Test
    void guestNeedsAName() {
        assertThatIllegalArgumentException().isThrownBy(() -> Player.guest("  "));
    }

    @Test
    void aDeletedPlayerKeepsNothingPersonal() {
        Player player = Player.withAccount("Zizou", "Zinedine Zidane", "K7Q");
        UUID photo = UUID.randomUUID();
        player.changePhoto(photo);
        player.declareSex(Sex.MAN);
        player.changeStrongFoot(StrongFoot.RIGHT);
        player.changePosition("FOOTBALL", "MIDFIELDER");

        assertThat(player.anonymize(Instant.now())).isEqualTo(photo);

        assertThat(player.getDisplayName()).isEqualTo(Player.DELETED_NAME);
        assertThat(player.getNickname()).isNull();
        assertThat(player.getTag()).isNull();
        assertThat(player.getHandle()).isEqualTo(Player.DELETED_NAME);
        assertThat(player.getPhotoImageId()).isNull();
        assertThat(player.getSex()).isNull();
        assertThat(player.getStrongFoot()).isNull();
        assertThat(player.getPositions()).isEmpty();
        assertThat(player.isGuest()).isTrue();
        assertThat(player.isDeleted()).isTrue();
    }

    @Test
    void onlyAPlayerWithAnAccountIsDeletedAndNoOneClaimsThem() {
        Player guest = Player.guest("Tonton");
        assertThatIllegalStateException().isThrownBy(() -> guest.anonymize(Instant.now()));

        Player deleted = Player.withAccount("Zizou", null, "K7Q");
        deleted.anonymize(Instant.now());
        assertThatIllegalStateException().isThrownBy(() -> deleted.anonymize(Instant.now()));
        assertThatIllegalStateException().isThrownBy(
                () -> deleted.claimAsAccountHolder(Player.identity("Zizou", null, "K7Q")));
    }
}
