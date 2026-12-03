package com.packsport.center.internal.importer;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.event.EventListener;
import org.springframework.scheduling.annotation.EnableScheduling;
import org.springframework.scheduling.annotation.Scheduled;

import com.packsport.center.internal.repository.CenterRepository;

/**
 * The weekly import of the centers (#89), like a Laravel scheduled command. Only when
 * {@code packsport.centers.import.enabled} is true: tests and local runs never call the source.
 * The first start with no center imports at once rather than waiting for the week.
 */
@Configuration
@EnableScheduling
@ConditionalOnProperty(name = "packsport.centers.import.enabled", havingValue = "true")
class CenterImportJob {

    private static final Logger log = LoggerFactory.getLogger(CenterImportJob.class);

    private final CenterImporter importer;
    private final CenterRepository centers;

    CenterImportJob(CenterImporter importer, CenterRepository centers) {
        this.importer = importer;
        this.centers = centers;
    }

    @EventListener(ApplicationReadyEvent.class)
    void importIfEmpty() {
        if (centers.findBySource(CenterImporter.SOURCE).isEmpty()) {
            run();
        }
    }

    @Scheduled(cron = "${packsport.centers.import.cron}")
    void run() {
        try {
            importer.importFromSource();
        } catch (RuntimeException failure) {
            // The source may be down: the list stays as it was, the next run tries again.
            log.warn("Import of the centers from Data ES failed: {}", failure.getMessage());
        }
    }
}
