package com.packsport.center.internal.dev;

import com.packsport.center.internal.model.Center;
import com.packsport.center.internal.model.CenterData;
import com.packsport.center.internal.repository.CenterRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

import java.time.Instant;
import java.util.List;

/**
 * Demo centers (#89), with the {@code dev} profile only, so the list works without calling Data ES.
 * Made-up names in real cities. With {@code PACKSPORT_CENTERS_IMPORT_ENABLED=true}, the real
 * import adds the centers of Data ES next to them.
 */
@Component
@Profile("dev")
@Order(0)
class DevCenterSeeder implements ApplicationRunner {

    static final String SOURCE = "DEMO";

    private static final Logger log = LoggerFactory.getLogger(DevCenterSeeder.class);

    private static final List<CenterData> CENTERS = List.of(
            new CenterData("Five Arena Lyon Gerland", "12 rue du Stade", "69007", "Lyon", "69387",
                    45.7270, 4.8320, 8, "Etablissement privé commercial", null),
            new CenterData("Soccer Park Villeurbanne", "4 avenue des Sports", "69100", "Villeurbanne", "69266",
                    45.7710, 4.8890, 6, "Etablissement privé commercial", null),
            new CenterData("Foot Indoor Paris 13", "88 boulevard Kellermann", "75013", "Paris", "75113",
                    48.8190, 2.3560, 5, "Etablissement privé commercial", null),
            new CenterData("Le Cinq de Saint-Étienne", "2 rue Bergson", "42000", "Saint-Étienne", "42218",
                    45.4460, 4.3900, 4, "Etablissement privé commercial", null),
            new CenterData("City Five Marseille", "20 traverse de la Martine", "13011", "Marseille", "13211",
                    43.2910, 5.4800, 7, "Etablissement privé commercial", null),
            new CenterData("Complexe municipal Jean-Bouin", "1 allée Jean-Bouin", "31200", "Toulouse", "31555",
                    43.6260, 1.4510, 2, "Commune", null));

    private final CenterRepository centers;

    DevCenterSeeder(CenterRepository centers) {
        this.centers = centers;
    }

    @Override
    public void run(ApplicationArguments args) {
        if (!centers.findBySource(SOURCE).isEmpty()) {
            log.info("Demo centers already exist, not seeded");
            return;
        }
        Instant now = Instant.now();
        for (int i = 0; i < CENTERS.size(); i++) {
            centers.save(new Center(SOURCE, "demo-" + (i + 1), CENTERS.get(i), now));
        }
        log.info("Seeded {} demo centers", CENTERS.size());
    }
}
