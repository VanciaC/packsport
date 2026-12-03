package com.packsport.center.internal.importer;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

import java.time.Duration;
import java.util.List;

/**
 * Reads the five-a-side pitches of Data ES in one call: the JSON export of the dataset, filtered
 * on the types kept (about 800 rows, 300 KB), so no paging.
 */
@Component
class DataEsClient {

    /** Terrain de foot 5x5, Terrain de soccer (indoor centers), Terrain de futsal extérieur. */
    static final List<String> PITCH_TYPES = List.of("2909", "2128", "2908");

    private static final String FIELDS = "equip_numero,inst_numero,inst_nom,inst_adresse,inst_cp,new_name,"
            + "new_code,equip_coordonnees,equip_prop_type,equip_url,inst_hs_bool";

    private final RestClient http;

    @Autowired
    DataEsClient(CenterImportProperties properties) {
        this(RestClient.builder().requestFactory(timeouts()), properties);
    }

    /** With a builder of our own: tests bind a fake server to it. */
    DataEsClient(RestClient.Builder builder, CenterImportProperties properties) {
        this.http = builder.baseUrl(properties.baseUrl().toString()).build();
    }

    private static SimpleClientHttpRequestFactory timeouts() {
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(Duration.ofSeconds(10));
        factory.setReadTimeout(Duration.ofMinutes(1));
        return factory;
    }

    List<DataEsRecord> fetchPitches() {
        String types = String.join(",", PITCH_TYPES.stream().map(code -> "\"" + code + "\"").toList());
        List<DataEsRecord> records = http.get()
                .uri(uri -> uri.path("/catalog/datasets/data-es/exports/json")
                        .queryParam("select", FIELDS)
                        .queryParam("where", "equip_type_code in (" + types + ")")
                        .build())
                .retrieve()
                .body(new ParameterizedTypeReference<>() {
                });
        return records == null ? List.of() : records;
    }
}
