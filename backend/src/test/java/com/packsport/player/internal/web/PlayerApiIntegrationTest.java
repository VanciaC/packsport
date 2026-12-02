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

import java.util.UUID;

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
    void findsAPlayerOnlyByTheirFullHandle() {
        String zorro = testPlayers.create("Zorro");
        testPlayers.create("Zorro");
        directory.registerGuest("Zorba");
        String handle = directory.findProfile(UUID.fromString(zorro)).orElseThrow().handle();

        // Case and spaces around the parts are ignored.
        MvcTestResult found = byHandle(zorro, " zorro # " + handle.substring(handle.indexOf('#') + 1).toLowerCase());
        assertThat(found).hasStatusOk();
        assertThat(found).bodyJson().extractingPath("$.id").isEqualTo(zorro);

        // A name, a partial handle, a wildcard or a guest's name: nobody (US-60).
        assertThat(byHandle(zorro, "Zorro")).hasStatus(HttpStatus.NOT_FOUND);
        assertThat(byHandle(zorro, handle.substring(0, handle.length() - 1))).hasStatus(HttpStatus.NOT_FOUND);
        assertThat(byHandle(zorro, "Zorro#%%%")).hasStatus(HttpStatus.NOT_FOUND);
        assertThat(byHandle(zorro, "Zorba")).hasStatus(HttpStatus.NOT_FOUND);
    }

    private MvcTestResult byHandle(String asPlayer, String handle) {
        return mvc.get().uri("/api/players/by-handle").queryParam("handle", handle)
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
