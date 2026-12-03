package com.packsport.center.internal.importer;

import com.packsport.TestcontainersConfiguration;
import com.packsport.center.internal.model.Center;
import com.packsport.center.internal.repository.CenterRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/** The import of Data ES pitches into centers (#89), against the real table. */
@SpringBootTest
@Import(TestcontainersConfiguration.class)
@Transactional
class CenterImporterIntegrationTest {

    private static final Instant NOW = Instant.parse("2026-12-07T04:00:00Z");

    @Autowired
    private CenterImporter importer;

    @Autowired
    private CenterRepository centers;

    @Test
    void thePitchesOfAnInstallationMakeOneCenter() {
        CenterImporter.ImportReport report = importer.importPitches(List.of(
                pitch("E1", "I1", "UrbanSoccer Toulouse", "Toulouse", "Non"),
                pitch("E2", "I1", "UrbanSoccer Toulouse", "Toulouse", "Non"),
                pitch("E3", "I2", "Soccer 5", "Lezennes", "Non")), NOW);

        assertThat(report).isEqualTo(new CenterImporter.ImportReport(2, 0, 0, 0));
        Center toulouse = center("I1");
        assertThat(toulouse.getName()).isEqualTo("UrbanSoccer Toulouse");
        assertThat(toulouse.getPitchCount()).isEqualTo(2);
        assertThat(toulouse.getLatitude()).isEqualTo(43.6);
        assertThat(toulouse.isActive()).isTrue();
    }

    @Test
    void runningAgainUpdatesWithoutDuplicates() {
        importer.importPitches(List.of(pitch("E1", "I1", "Soccer 5", "Lezennes", "Non")), NOW);
        var firstId = center("I1").getId();

        CenterImporter.ImportReport report = importer.importPitches(List.of(
                pitch("E1", "I1", "Soccer Five", "Lezennes", "Non"),
                pitch("E2", "I1", "Soccer Five", "Lezennes", "Non")), NOW.plusSeconds(60));

        assertThat(report).isEqualTo(new CenterImporter.ImportReport(0, 1, 0, 0));
        assertThat(centers.findBySource(CenterImporter.SOURCE)).hasSize(1);
        Center center = center("I1");
        assertThat(center.getId()).isEqualTo(firstId);
        assertThat(center.getName()).isEqualTo("Soccer Five");
        assertThat(center.getPitchCount()).isEqualTo(2);
    }

    @Test
    void aCenterGoneFromTheSourceIsKeptInactiveAndComesBack() {
        importer.importPitches(List.of(
                pitch("E1", "I1", "Soccer 5", "Lezennes", "Non"),
                pitch("E2", "I2", "Urban Foot", "Orsay", "Non")), NOW);

        CenterImporter.ImportReport report = importer.importPitches(List.of(
                pitch("E1", "I1", "Soccer 5", "Lezennes", "Non")), NOW);
        assertThat(report.deactivated()).isEqualTo(1);
        assertThat(center("I2").isActive()).isFalse();

        importer.importPitches(List.of(
                pitch("E1", "I1", "Soccer 5", "Lezennes", "Non"),
                pitch("E2", "I2", "Urban Foot", "Orsay", "Non")), NOW);
        assertThat(center("I2").isActive()).isTrue();
    }

    @Test
    void outOfServiceAndIncompleteInstallationsAreLeftOut() {
        CenterImporter.ImportReport report = importer.importPitches(List.of(
                pitch("E1", "I1", "Soccer 5", "Lezennes", "Non"),
                pitch("E2", "I2", "Fermé", "Orsay", "Oui"),
                pitch("E3", "I3", " ", "Orsay", "Non")), NOW);

        assertThat(report).isEqualTo(new CenterImporter.ImportReport(1, 0, 0, 1));
        assertThat(centers.findBySource(CenterImporter.SOURCE)).extracting(Center::getExternalId).containsExactly("I1");
    }

    @Test
    void anEmptyAnswerKeepsTheList() {
        importer.importPitches(List.of(pitch("E1", "I1", "Soccer 5", "Lezennes", "Non")), NOW);

        assertThatThrownBy(() -> importer.importPitches(List.of(), NOW)).isInstanceOf(IllegalStateException.class);
        assertThat(center("I1").isActive()).isTrue();
    }

    private Center center(String installationId) {
        return centers.findBySource(CenterImporter.SOURCE).stream()
                .filter(center -> center.getExternalId().equals(installationId))
                .findFirst().orElseThrow();
    }

    private static DataEsRecord pitch(String pitchId, String installationId, String name, String city,
            String outOfService) {
        return new DataEsRecord(pitchId, installationId, name, "1 rue du Stade", "31000", city, "31555",
                new DataEsRecord.Coordinates(43.6, 1.44), "Etablissement privé commercial", null, outOfService);
    }
}
