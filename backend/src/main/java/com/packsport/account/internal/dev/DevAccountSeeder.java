package com.packsport.account.internal.dev;

import com.packsport.account.internal.service.AccountService;
import com.packsport.account.internal.service.RegisterAccount;
import com.packsport.player.Sex;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Locale;

/**
 * Fills an empty local database with demo players who can log in, e.g.
 * {@code alice@packsport.dev} / {@value #PASSWORD}. Runs at startup with the
 * {@code dev} profile only, before the seeders that need players.
 */
@Component
@Profile("dev")
@Order(1)
class DevAccountSeeder implements ApplicationRunner {

    static final String PASSWORD = "packsport-dev1";

    /** Nicknames, except two players who only give their real name. */
    static final List<String> NICKNAMES = List.of(
            "Alice", "Bob", "Chloe", "David", "Emma", "Farid",
            "Gabriel", "Hugo", "Ines", "Jules", "Karim", "Lea");

    private static final Logger log = LoggerFactory.getLogger(DevAccountSeeder.class);

    private final AccountService accountService;

    DevAccountSeeder(AccountService accountService) {
        this.accountService = accountService;
    }

    @Override
    public void run(ApplicationArguments args) {
        if (accountService.count() > 0) {
            log.info("Accounts already exist, demo players not seeded");
            return;
        }
        for (int i = 0; i < NICKNAMES.size(); i++) {
            String name = NICKNAMES.get(i);
            String email = name.toLowerCase(Locale.ROOT) + "@packsport.dev";
            // Jules and Karim only give their real name: the card shows it instead of a nickname.
            boolean realNameOnly = name.equals("Jules") || name.equals("Karim");
            Sex sex = sexOf(name);
            accountService.register(realNameOnly
                    ? new RegisterAccount(email, PASSWORD, null, name + " Martin", sex)
                    : new RegisterAccount(email, PASSWORD, name, null, sex));
        }
        log.info("Seeded {} demo players, e.g. alice@packsport.dev / {}", NICKNAMES.size(), PASSWORD);
    }

    /** #183: five women, six men, and Karim who left it undefined (he can set it in his profile). */
    static Sex sexOf(String name) {
        return switch (name) {
            case "Alice", "Chloe", "Emma", "Ines", "Lea" -> Sex.WOMAN;
            case "Karim" -> null;
            default -> Sex.MAN;
        };
    }
}
