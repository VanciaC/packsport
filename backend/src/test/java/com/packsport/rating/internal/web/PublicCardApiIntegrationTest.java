package com.packsport.rating.internal.web;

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
import org.springframework.http.HttpStatus;
import org.springframework.test.web.servlet.assertj.MockMvcTester;
import org.springframework.test.web.servlet.assertj.MvcTestResult;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * End-to-end test of a player's profile through a shared link (US-61): open without a token, only
 * for players with an account, over the periods of the card but never one match. The averages it
 * shows, and what it leaves out, are tested with signed ratings in SignedRatingsApiIntegrationTest.
 */
@SpringBootTest
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
@Transactional
class PublicCardApiIntegrationTest {

    @Autowired
    private MockMvcTester mvc;

    @Autowired
    private PlayerDirectory directory;

    @Autowired
    private TokenService tokens;

    @Test
    void anyoneOpensTheProfileOfAPlayerWithAnAccount() {
        String zizou = new TestPlayers(directory, tokens).create("Zizou");

        MvcTestResult profile = card(zizou, "");

        assertThat(profile).hasStatusOk();
        assertThat(profile).bodyJson().extractingPath("$.displayName").isEqualTo("Zizou");
        assertThat(profile).bodyJson().extractingPath("$.handle").asString().startsWith("Zizou#");
        assertThat(profile).bodyJson().extractingPath("$.period").isEqualTo("ALL_TIME");
        // Under three raters, nothing is shown yet (RG-09).
        assertThat(profile).bodyJson().extractingPath("$.overall").isNull();
        assertThat(card(zizou, "&period=SEASON")).hasStatusOk();
        assertThat(card(zizou, "&period=LAST_30_DAYS")).hasStatusOk();
    }

    @Test
    void aLoggedInPlayerOpensItToo() {
        TestPlayers players = new TestPlayers(directory, tokens);
        String zizou = players.create("Zizou");

        assertThat(mvc.get().uri("/api/public/players/" + zizou + "/card?sportCode=FOOTBALL")
                .header(HttpHeaders.AUTHORIZATION, players.bearer(players.create("Karim")))
                .exchange()).hasStatusOk();
    }

    @Test
    void aGuestOrAnUnknownPlayerHasNoProfile() {
        String guest = directory.registerGuest("Tonton").toString();

        assertThat(card(guest, "")).hasStatus(HttpStatus.NOT_FOUND);
        assertThat(card(UUID.randomUUID().toString(), "")).hasStatus(HttpStatus.NOT_FOUND);
    }

    @Test
    void oneMatchStaysInsideTheApp() {
        String zizou = new TestPlayers(directory, tokens).create("Zizou");

        assertThat(card(zizou, "&period=LAST_MATCH")).hasStatus(HttpStatus.BAD_REQUEST);
        assertThat(card(zizou, "&period=MATCH")).hasStatus(HttpStatus.BAD_REQUEST);
        assertThat(mvc.get().uri("/api/public/players/" + zizou + "/card?sportCode=PETANQUE").exchange())
                .hasStatus(HttpStatus.BAD_REQUEST);
    }

    private MvcTestResult card(String playerId, String query) {
        return mvc.get().uri("/api/public/players/" + playerId + "/card?sportCode=FOOTBALL" + query).exchange();
    }
}
