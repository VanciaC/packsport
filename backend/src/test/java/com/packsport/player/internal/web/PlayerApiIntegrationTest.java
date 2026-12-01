package com.packsport.player.internal.web;

import com.packsport.TestPlayers;
import com.packsport.TestcontainersConfiguration;
import com.packsport.account.internal.service.TokenService;
import com.packsport.player.PlayerDirectory;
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

import static org.assertj.core.api.Assertions.assertThat;

/**
 * End-to-end test of the player API: full application context, real Postgres
 * (Testcontainers), no mocks. Each test runs in a transaction rolled back at the end,
 * which works because MockMvc handles the request on the test thread.
 */
@SpringBootTest
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
@Transactional
class PlayerApiIntegrationTest {

    @Autowired
    private MockMvcTester mvc;

    @Autowired
    private PlayerDirectory directory;

    @Autowired
    private TokenService tokens;

    private TestPlayers testPlayers;

    @BeforeEach
    void setUp() {
        testPlayers = new TestPlayers(directory, tokens);
    }

    @Test
    void playerCanBeFetchedAndListed() {
        String zizou = testPlayers.create("Zizou");
        String bearer = testPlayers.bearer(zizou);

        assertThat(mvc.get().uri("/api/players/" + zizou).header(HttpHeaders.AUTHORIZATION, bearer).exchange())
                .hasStatusOk()
                .bodyJson().extractingPath("$.handle").asString().matches("Zizou#[A-Z0-9]{3}");

        assertThat(mvc.get().uri("/api/players").header(HttpHeaders.AUTHORIZATION, bearer).exchange())
                .hasStatusOk()
                .bodyJson().extractingPath("$[*].id").asArray().contains(zizou);
    }

    @Test
    void searchesPlayersByAPartOfTheirName() {
        String zorglub = testPlayers.create("Zorglub");
        String zorro = testPlayers.create("Zorro");
        directory.registerGuest("Zorba");

        MvcTestResult found = search(zorro, "ZOR");

        // Ignoring case, by name; the guest belongs to one match and is never found.
        assertThat(found).hasStatusOk();
        assertThat(found).bodyJson().extractingPath("$[*].id").asArray().containsExactly(zorglub, zorro);
    }

    @Test
    void searchesByTheStartOfAHandle() throws Exception {
        String zorro = testPlayers.create("Zorro");
        testPlayers.create("Zorro");
        String tag = com.jayway.jsonpath.JsonPath.read(mvc.get().uri("/api/players/" + zorro)
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(zorro)).exchange()
                .getResponse().getContentAsString(), "$.tag");

        MvcTestResult found = search(zorro, "zorro#" + tag.toLowerCase());

        assertThat(found).bodyJson().extractingPath("$[*].id").asArray().containsExactly(zorro);
    }

    @Test
    void aTypedWildcardIsJustACharacter() {
        String player = testPlayers.create("Zorro");

        assertThat(search(player, "%")).bodyJson().extractingPath("$").asArray().isEmpty();
        assertThat(search(player, "   ")).bodyJson().extractingPath("$").asArray().isEmpty();
    }

    private MvcTestResult search(String asPlayer, String query) {
        return mvc.get().uri("/api/players").queryParam("q", query)
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(asPlayer)).exchange();
    }

    @Test
    void rejectsMalformedId() {
        String bearer = testPlayers.bearer(testPlayers.create("Zizou"));

        assertThat(mvc.get().uri("/api/players/not-a-uuid").header(HttpHeaders.AUTHORIZATION, bearer).exchange())
                .hasStatus(HttpStatus.BAD_REQUEST);
    }

    @Test
    void requiresAToken() {
        assertThat(mvc.get().uri("/api/players").exchange()).hasStatus(HttpStatus.UNAUTHORIZED);
    }

    @Test
    void rejectsAForgedToken() {
        assertThat(mvc.get().uri("/api/players").header(HttpHeaders.AUTHORIZATION, "Bearer not.a.jwt").exchange())
                .hasStatus(HttpStatus.UNAUTHORIZED);
    }
}
