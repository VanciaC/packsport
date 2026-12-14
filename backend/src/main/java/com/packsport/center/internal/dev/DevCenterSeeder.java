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
import java.util.Set;
import java.util.stream.Collectors;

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
                    43.6260, 1.4510, 2, "Commune", null),
            // #292: names that look alike, so the search has something to rank.
            center("Urban Five Lyon Confluence", "69002", "Lyon", 45.7410, 4.8180, 6),
            center("Urban Five Villeurbanne", "69100", "Villeurbanne", 45.7660, 4.8800, 5),
            center("Urban Five Toulouse Purpan", "31300", "Toulouse", 43.6080, 1.4010, 7),
            center("Urban Five Marseille Prado", "13008", "Marseille", 43.2680, 5.3870, 6),
            center("Urbaine Arena Grenoble", "38000", "Grenoble", 45.1880, 5.7240, 4),
            center("Five Arena Paris Bercy", "75012", "Paris", 48.8380, 2.3830, 8),
            center("Five Arena Nantes", "44000", "Nantes", 47.2180, -1.5540, 6),
            center("Soccer Club Lyon Vaise", "69009", "Lyon", 45.7750, 4.8050, 5),
            center("Soccer Indoor Bordeaux Lac", "33300", "Bordeaux", 44.8820, -0.5640, 7),
            center("Le Cinq Lille Centre", "59000", "Lille", 50.6320, 3.0580, 4),
            center("Le Cinq Rennes", "35000", "Rennes", 48.1110, -1.6800, 5),
            center("City Foot Nice", "06000", "Nice", 43.7030, 7.2660, 3),
            center("Complexe municipal Pierre-de-Coubertin", "69100", "Villeurbanne", 45.7700, 4.8790, 2));

    /** A made-up private center, its address and city code left out. */
    private static CenterData center(String name, String postalCode, String city, double latitude,
                                     double longitude, int pitches) {
        return new CenterData(name, null, postalCode, city, null, latitude, longitude, pitches,
                "Etablissement privé commercial", null);
    }

    private final CenterRepository centers;

    DevCenterSeeder(CenterRepository centers) {
        this.centers = centers;
    }

    @Override
    public void run(ApplicationArguments args) {
        // The ones a database seeded before is missing are added (#292): ids follow the list.
        Set<String> known = centers.findBySource(SOURCE).stream()
                .map(Center::getExternalId)
                .collect(Collectors.toSet());
        Instant now = Instant.now();
        int added = 0;
        for (int i = 0; i < CENTERS.size(); i++) {
            String id = "demo-" + (i + 1);
            if (!known.contains(id)) {
                centers.save(new Center(SOURCE, id, CENTERS.get(i), now));
                added++;
            }
        }
        log.info("Seeded {} demo centers", added);
    }
}
