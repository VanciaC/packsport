package com.packsport.center.internal.importer;

import com.packsport.center.internal.model.Center;
import com.packsport.center.internal.model.CenterData;
import com.packsport.center.internal.repository.CenterRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.function.Function;
import java.util.stream.Collectors;

/**
 * Turns the pitches of Data ES into centers (#89): one per installation, its pitches counted.
 * Upserts by installation number, so running it again updates and never duplicates; a center no
 * longer in the source becomes inactive, kept for the matches played there.
 */
@Service
public class CenterImporter {

    public static final String SOURCE = "DATA_ES";

    private static final Logger log = LoggerFactory.getLogger(CenterImporter.class);

    private final CenterRepository centers;
    private final DataEsClient client;

    CenterImporter(CenterRepository centers, DataEsClient client) {
        this.centers = centers;
        this.client = client;
    }

    /** Fetches the source and imports it, in one transaction: a failed call changes nothing. */
    @Transactional
    public ImportReport importFromSource() {
        ImportReport report = importPitches(client.fetchPitches(), Instant.now());
        log.info("Centers imported from Data ES: {}", report);
        return report;
    }

    /** The import itself, for pitches already read. */
    @Transactional
    public ImportReport importPitches(List<DataEsRecord> pitches, Instant now) {
        if (pitches.isEmpty()) {
            // An empty answer is a broken source, not a France without pitches: keep the list.
            throw new IllegalStateException("Data ES returned no pitch: import cancelled");
        }
        Map<String, List<DataEsRecord>> byInstallation = pitches.stream()
                .filter(pitch -> pitch.installationId() != null && !pitch.isOutOfService())
                .collect(Collectors.groupingBy(DataEsRecord::installationId, LinkedHashMap::new, Collectors.toList()));
        Map<String, Center> existing = centers.findBySource(SOURCE).stream()
                .collect(Collectors.toMap(Center::getExternalId, Function.identity()));
        int created = 0;
        int updated = 0;
        int skipped = 0;
        for (Map.Entry<String, List<DataEsRecord>> installation : byInstallation.entrySet()) {
            CenterData data;
            try {
                data = toCenter(installation.getValue());
            } catch (IllegalArgumentException invalid) {
                skipped++;
                continue;
            }
            Center center = existing.get(installation.getKey());
            if (center == null) {
                centers.save(new Center(SOURCE, installation.getKey(), data, now));
                created++;
            } else {
                center.update(data, now);
                updated++;
            }
        }
        int deactivated = 0;
        for (Center center : existing.values()) {
            if (center.isActive() && !byInstallation.containsKey(center.getExternalId())) {
                center.deactivate();
                deactivated++;
            }
        }
        return new ImportReport(created, updated, deactivated, skipped);
    }

    /** The fields of an installation are the same on each of its pitches: the first one is read. */
    private static CenterData toCenter(List<DataEsRecord> pitches) {
        DataEsRecord first = pitches.getFirst();
        DataEsRecord.Coordinates coordinates = first.coordinates();
        String url = pitches.stream().map(DataEsRecord::url).filter(Objects::nonNull).findFirst().orElse(null);
        long pitchCount = pitches.stream().map(DataEsRecord::pitchId).distinct().count();
        return new CenterData(trim(first.name()), trim(first.address()), trim(first.postalCode()), trim(first.city()),
                trim(first.cityCode()), coordinates == null ? null : coordinates.lat(),
                coordinates == null ? null : coordinates.lon(), (int) pitchCount, trim(first.ownerType()), trim(url));
    }

    private static String trim(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }

    /** What an import did, for the log. */
    public record ImportReport(int created, int updated, int deactivated, int skipped) {
    }
}
