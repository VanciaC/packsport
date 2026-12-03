package com.packsport.center.internal.importer;

import org.springframework.boot.context.properties.ConfigurationProperties;

import java.net.URI;

/**
 * The import of the centers from Data ES (#89).
 *
 * @param enabled whether the weekly import runs; off by default so tests and local runs never
 *                call the source (the dev profile seeds demo centers instead)
 * @param cron    when it runs, Spring cron syntax
 * @param baseUrl the Opendatasoft API of Data ES
 */
@ConfigurationProperties("packsport.centers.import")
public record CenterImportProperties(boolean enabled, String cron, URI baseUrl) {
}
