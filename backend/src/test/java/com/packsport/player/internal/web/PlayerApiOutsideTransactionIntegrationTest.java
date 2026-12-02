package com.packsport.player.internal.web;

import com.packsport.TestPlayers;
import com.packsport.TestcontainersConfiguration;
import com.packsport.account.internal.service.TokenService;
import com.packsport.player.PlayerDirectory;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpHeaders;
import org.springframework.test.web.servlet.assertj.MockMvcTester;

import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * The player routes as the real API runs them: without a test transaction around the request.
 * The other API tests are @Transactional, which keeps a Hibernate session open during the
 * request and hid a LazyInitializationException (positions and atouts read after the
 * transaction, open-in-view being off). The players created here are committed, with a random
 * name so they never meet another test's.
 */
@SpringBootTest
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
class PlayerApiOutsideTransactionIntegrationTest {

    @Autowired
    private MockMvcTester mvc;

    @Autowired
    private PlayerDirectory directory;

    @Autowired
    private TokenService tokens;

    @Test
    void playersAreServedWithTheirPositionsAndAtoutsOutsideATransaction() {
        TestPlayers testPlayers = new TestPlayers(directory, tokens);
        String name = "Lazy" + UUID.randomUUID().toString().substring(0, 8);
        String player = testPlayers.create(name);
        directory.changePosition(UUID.fromString(player), "FOOTBALL", "MIDFIELDER");
        String bearer = testPlayers.bearer(player);

        assertThat(mvc.get().uri("/api/players/" + player).header(HttpHeaders.AUTHORIZATION, bearer))
                .hasStatusOk()
                .bodyJson().extractingPath("$.positions.FOOTBALL").isEqualTo("MIDFIELDER");
        String handle = directory.findProfile(UUID.fromString(player)).orElseThrow().handle();
        assertThat(mvc.get().uri("/api/players/by-handle").queryParam("handle", handle)
                .header(HttpHeaders.AUTHORIZATION, bearer))
                .hasStatusOk()
                .bodyJson().extractingPath("$.positions.FOOTBALL").isEqualTo("MIDFIELDER");
        assertThat(mvc.get().uri("/api/players").header(HttpHeaders.AUTHORIZATION, bearer)).hasStatusOk();
    }
}
