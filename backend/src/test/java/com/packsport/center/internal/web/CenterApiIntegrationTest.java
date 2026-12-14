package com.packsport.center.internal.web;

import com.packsport.TestPlayers;
import com.packsport.TestcontainersConfiguration;
import com.packsport.account.internal.service.TokenService;
import com.packsport.center.CenterDirectory;
import com.packsport.center.internal.model.Center;
import com.packsport.center.internal.model.CenterData;
import com.packsport.center.internal.repository.CenterRepository;
import com.packsport.player.PlayerDirectory;
import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.test.web.servlet.assertj.MockMvcTester;
import org.springframework.test.web.servlet.assertj.MvcTestResult;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

/** Searching the centers (#89): by name, city or postal code, accents ignored, inactive left out. */
@SpringBootTest
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
@Transactional
class CenterApiIntegrationTest {

    @Autowired
    private MockMvcTester mvc;

    @Autowired
    private CenterRepository centers;

    @Autowired
    private CenterDirectory directory;

    @Autowired
    private PlayerDirectory players;

    @Autowired
    private TokenService tokens;

    private String alice;
    private Center gone;

    @BeforeEach
    void createCenters() {
        TestPlayers testPlayers = new TestPlayers(players, tokens);
        alice = testPlayers.bearer(testPlayers.create("Alice"));
        centers.deleteAll();
        Instant now = Instant.now();
        centers.save(new Center("TEST", "1", data("UrbanSoccer Toulouse Sept Deniers", "31200", "Toulouse"), now));
        centers.save(new Center("TEST", "2", data("UrbanSoccer Évry", "91000", "Évry-Courcouronnes"), now));
        centers.save(new Center("TEST", "3", data("Le Five Toulouse", "31400", "Toulouse"), now));
        gone = new Center("TEST", "4", data("Soccer Fermé", "31100", "Toulouse"), now);
        gone.deactivate();
        centers.save(gone);
    }

    @Test
    void everyWordMustMatchAccentsIgnored() throws Exception {
        assertThat(names(search("urban toulouse"))).containsExactly("UrbanSoccer Toulouse Sept Deniers");
        assertThat(names(search("EVRY"))).containsExactly("UrbanSoccer Évry");
        assertThat(names(search("31400"))).containsExactly("Le Five Toulouse");
        assertThat(search("urban toulouse")).bodyJson().extractingPath("$[0].pitchCount").isEqualTo(3);
    }

    @Test
    void anInactiveCenterIsNotOfferedButStaysKnown() throws Exception {
        assertThat(names(search("toulouse"))).containsExactly("Le Five Toulouse", "UrbanSoccer Toulouse Sept Deniers");
        assertThat(directory.find(gone.getId())).hasValueSatisfying(center -> assertThat(center.name()).isEqualTo("Soccer Fermé"));
    }

    @Test
    void underThreeLettersFindsNothing() throws Exception {
        assertThat(names(search("t"))).isEmpty();
        assertThat(names(search("to"))).isEmpty();
    }

    @Test
    void theStartOfANameComesFirstAndTyposAreForgiven() throws Exception {
        // #292: "urban" starts the UrbanSoccer names; Évry's comes after Toulouse's by name.
        assertThat(names(search("urban"))).containsExactly("UrbanSoccer Évry", "UrbanSoccer Toulouse Sept Deniers");
        assertThat(names(search("urbansocer tolouse"))).containsExactly("UrbanSoccer Toulouse Sept Deniers");
        assertThat(names(search("le fiv"))).first().isEqualTo("Le Five Toulouse");
    }

    @Test
    void signedInPlayersOnly() {
        assertThat(mvc.get().uri("/api/centers?query=toulouse")).hasStatus(HttpStatus.UNAUTHORIZED);
    }

    private MvcTestResult search(String query) {
        return mvc.get().uri("/api/centers").param("query", query)
                .header(HttpHeaders.AUTHORIZATION, alice).exchange();
    }

    private static List<String> names(MvcTestResult result) throws Exception {
        assertThat(result).hasStatusOk();
        return JsonPath.read(result.getResponse().getContentAsString(), "$[*].name");
    }

    private static CenterData data(String name, String postalCode, String city) {
        return new CenterData(name, null, postalCode, city, null, 43.6, 1.44, 3, null, null);
    }
}
