package com.packsport.account.internal.dev;

import com.packsport.TestcontainersConfiguration;
import com.packsport.account.internal.service.AccountService;
import com.packsport.player.PlayerDirectory;
import com.packsport.player.PlayerProfile;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.DefaultApplicationArguments;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.ActiveProfiles;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;

/** The {@code dev} profile runs the seeders when the context starts, on its own database. */
@SpringBootTest
@ActiveProfiles("dev")
@Import(TestcontainersConfiguration.class)
class DevAccountSeederTest {

    @Autowired
    private DevAccountSeeder seeder;

    @Autowired
    private AccountService accountService;

    @Autowired
    private PlayerDirectory players;

    @Test
    void seedsPlayersWhoCanLogIn() {
        assertThat(accountService.count()).isEqualTo(DevAccountSeeder.NICKNAMES.size());
        assertThatCode(() -> accountService.login("alice@packsport.dev", DevAccountSeeder.PASSWORD))
                .doesNotThrowAnyException();
    }

    @Test
    void somePlayersOnlyGiveTheirRealName() {
        PlayerProfile karim = accountService.findByPlayerId(
                        accountService.login("karim@packsport.dev", DevAccountSeeder.PASSWORD).player().id())
                .flatMap(account -> players.findProfile(account.getPlayerId()))
                .orElseThrow();

        assertThat(karim.nickname()).isNull();
        assertThat(karim.displayName()).isEqualTo("Karim Martin");
    }

    @Test
    void doesNothingWhenAccountsExist() {
        seeder.run(new DefaultApplicationArguments());

        assertThat(accountService.count()).isEqualTo(DevAccountSeeder.NICKNAMES.size());
    }
}
