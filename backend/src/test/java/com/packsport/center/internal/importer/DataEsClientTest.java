package com.packsport.center.internal.importer;

import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestClient;

import java.net.URI;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.queryParam;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;
import static org.hamcrest.Matchers.startsWith;

/** The call to Data ES (#89), against a fake server: the filter sent and the fields read. */
class DataEsClientTest {

    @Test
    void readsTheFiveASidePitchesOfTheExport() {
        RestClient.Builder builder = RestClient.builder();
        MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();
        DataEsClient client = new DataEsClient(builder,
                new CenterImportProperties(true, "-", URI.create("https://data.example/api")));
        server.expect(requestTo(startsWith("https://data.example/api/catalog/datasets/data-es/exports/json")))
                // The matcher sees the value as sent, URL-encoded.
                .andExpect(queryParam("where", "equip_type_code%20in%20(%222909%22,%222128%22,%222908%22)"))
                .andRespond(withSuccess("""
                        [{"equip_numero": "E001I2B0420003", "inst_numero": "I2B0420003", "inst_nom": "SOCCER GOAL",
                          "inst_adresse": "RN 193 Avenue de Valrose", "inst_cp": "20290", "new_name": "Borgo",
                          "new_code": "2B042", "equip_coordonnees": {"lon": 9.44, "lat": 42.59},
                          "equip_prop_type": "Etablissement privé commercial", "equip_url": null,
                          "inst_hs_bool": "Non", "equip_type_code": "2128"}]""", MediaType.APPLICATION_JSON));

        List<DataEsRecord> pitches = client.fetchPitches();

        server.verify();
        assertThat(pitches).containsExactly(new DataEsRecord("E001I2B0420003", "I2B0420003", "SOCCER GOAL",
                "RN 193 Avenue de Valrose", "20290", "Borgo", "2B042", new DataEsRecord.Coordinates(42.59, 9.44),
                "Etablissement privé commercial", null, "Non"));
    }
}
