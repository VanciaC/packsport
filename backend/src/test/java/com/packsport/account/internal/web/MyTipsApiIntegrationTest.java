package com.packsport.account.internal.web;

import com.jayway.jsonpath.JsonPath;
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
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.assertj.MockMvcTester;
import org.springframework.test.web.servlet.assertj.MvcTestResult;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

/** The tips a player has seen, kept by the API (#371). Each test is rolled back. */
@SpringBootTest
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
@Transactional
class MyTipsApiIntegrationTest {

    @Autowired
    private MockMvcTester mvc;

    @Autowired
    private PlayerDirectory directory;

    @Autowired
    private TokenService tokens;

    private String bearer;

    @BeforeEach
    void signUp() throws Exception {
        MvcTestResult registered = mvc.post().uri("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\": \"tips-" + UUID.randomUUID()
                        + "@example.com\", \"password\": \"correct-horse-7\", \"nickname\": \"Zizou\"}")
                .exchange();
        bearer = "Bearer " + JsonPath.read(registered.getResponse().getContentAsString(), "$.accessToken");
    }

    @Test
    void aNewPlayerHasSeenNoTip() throws Exception {
        assertThat(seenTips()).isEmpty();
    }

    @Test
    void remembersTheTipsSeenOnceEach() throws Exception {
        assertThat(markSeen("CARD")).hasStatus(HttpStatus.NO_CONTENT);
        assertThat(markSeen("WELCOME")).hasStatus(HttpStatus.NO_CONTENT);
        assertThat(markSeen("CARD")).hasStatus(HttpStatus.NO_CONTENT);

        assertThat(seenTips()).containsExactly("WELCOME", "CARD");
    }

    @Test
    void refusesAnUnknownTip() {
        assertThat(markSeen("NOPE")).hasStatus(HttpStatus.BAD_REQUEST);
    }

    @Test
    void aPlayerWithoutAccountHasNowhereToKeepTips() {
        TestPlayers players = new TestPlayers(directory, tokens);
        String withoutAccount = players.create("Titi");

        MvcTestResult result = mvc.put().uri("/api/me/tips/CARD")
                .header(HttpHeaders.AUTHORIZATION, players.bearer(withoutAccount)).exchange();

        assertThat(result).hasStatus(HttpStatus.NOT_FOUND);
    }

    @Test
    void needsToBeLoggedIn() {
        assertThat(mvc.put().uri("/api/me/tips/CARD").exchange()).hasStatus(HttpStatus.UNAUTHORIZED);
    }

    private MvcTestResult markSeen(String tip) {
        return mvc.put().uri("/api/me/tips/" + tip).header(HttpHeaders.AUTHORIZATION, bearer).exchange();
    }

    private List<String> seenTips() throws Exception {
        MvcTestResult me = mvc.get().uri("/api/me").header(HttpHeaders.AUTHORIZATION, bearer).exchange();
        return JsonPath.read(me.getResponse().getContentAsString(), "$.seenTips");
    }
}
