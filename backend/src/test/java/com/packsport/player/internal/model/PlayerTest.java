package com.packsport.player.internal.model;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.NullSource;
import org.junit.jupiter.params.provider.ValueSource;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatIllegalArgumentException;

/** Plain unit tests: no Spring, no database. */
class PlayerTest {

    @Test
    void trimsDisplayName() {
        Player player = new Player("  Zizou  ");

        assertThat(player.getDisplayName()).isEqualTo("Zizou");
        assertThat(player.getCreatedAt()).isNotNull();
    }

    @ParameterizedTest
    @NullSource
    @ValueSource(strings = {"", "   "})
    void rejectsBlankDisplayName(String displayName) {
        assertThatIllegalArgumentException().isThrownBy(() -> new Player(displayName));
    }

    @Test
    void rejectsTooLongDisplayName() {
        String tooLong = "a".repeat(Player.DISPLAY_NAME_MAX_LENGTH + 1);

        assertThatIllegalArgumentException().isThrownBy(() -> new Player(tooLong));
    }

    @Test
    void renameAppliesSameRules() {
        Player player = new Player("Zizou");

        player.rename(" Zidane ");

        assertThat(player.getDisplayName()).isEqualTo("Zidane");
        assertThatIllegalArgumentException().isThrownBy(() -> player.rename(" "));
    }
}
