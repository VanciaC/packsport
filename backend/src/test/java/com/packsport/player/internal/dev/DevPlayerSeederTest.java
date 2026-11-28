package com.packsport.player.internal.dev;

import com.packsport.TestcontainersConfiguration;
import com.packsport.player.internal.model.Player;
import com.packsport.player.internal.service.PlayerService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.DefaultApplicationArguments;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.ActiveProfiles;

import static org.assertj.core.api.Assertions.assertThat;

/** The {@code dev} profile runs the seeders when the context starts, on its own database. */
@SpringBootTest
@ActiveProfiles("dev")
@Import(TestcontainersConfiguration.class)
class DevPlayerSeederTest {

    @Autowired
    private DevPlayerSeeder seeder;

    @Autowired
    private PlayerService playerService;

    @Test
    void seedsDemoPlayersAtStartup() {
        assertThat(playerService.findAll())
                .extracting(Player::getDisplayName)
                .containsExactlyElementsOf(DevPlayerSeeder.NAMES);
    }

    @Test
    void doesNothingWhenPlayersExist() {
        seeder.run(new DefaultApplicationArguments());

        assertThat(playerService.count()).isEqualTo(DevPlayerSeeder.NAMES.size());
    }
}
