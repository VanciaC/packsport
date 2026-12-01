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

import static org.assertj.core.api.Assertions.assertThat;

/** Changing one's nickname, real name and tag end to end (US-03, #20). Each test is rolled back. */
@SpringBootTest
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
@Transactional
class MyIdentityApiIntegrationTest {

    @Autowired
    private MockMvcTester mvc;

    @Autowired
    private PlayerDirectory directory;

    @Autowired
    private TokenService tokens;

    private TestPlayers testPlayers;
    private String player;

    @BeforeEach
    void createPlayer() {
        testPlayers = new TestPlayers(directory, tokens);
        player = testPlayers.create("Zizou");
    }

    @Test
    void changesTheNamesAndTheTag() {
        MvcTestResult changed = change("{\"nickname\":\"Zidane\",\"fullName\":\"Zinedine Zidane\",\"tag\":\"ZZ5\"}");

        assertThat(changed).hasStatusOk();
        assertThat(changed).bodyJson().extractingPath("$.handle").isEqualTo("Zidane#ZZ5");
        MvcTestResult profile = profile(player);
        assertThat(profile).bodyJson().extractingPath("$.nickname").isEqualTo("Zidane");
        assertThat(profile).bodyJson().extractingPath("$.fullName").isEqualTo("Zinedine Zidane");
        assertThat(profile).bodyJson().extractingPath("$.tag").isEqualTo("ZZ5");
    }

    @Test
    void writesTheTagInCapitals() {
        assertThat(change("{\"nickname\":\"Zidane\",\"tag\":\"zz5\"}")).bodyJson()
                .extractingPath("$.handle").isEqualTo("Zidane#ZZ5");
    }

    @Test
    void keepingOneselfsHandleIsNotTakingIt() {
        String tag = tagOf(player);

        MvcTestResult changed = change("{\"nickname\":\"Zizou\",\"fullName\":\"Zinedine Zidane\",\"tag\":\"" + tag + "\"}");

        assertThat(changed).hasStatusOk();
        assertThat(changed).bodyJson().extractingPath("$.handle").isEqualTo("Zizou#" + tag);
    }

    @Test
    void refusesAHandleAnotherPlayerHas() {
        String other = testPlayers.create("Titi");
        String tag = tagOf(other);

        // Same rule as the unique index: the case of the name does not matter.
        MvcTestResult refused = change("{\"nickname\":\"titi\",\"tag\":\"" + tag + "\"}");

        assertThat(refused).hasStatus(HttpStatus.CONFLICT);
        assertThat(refused).bodyJson().extractingPath("$.detail")
                .isEqualTo("The handle titi#" + tag + " is already taken");
        assertThat(profile(player)).bodyJson().extractingPath("$.nickname").isEqualTo("Zizou");
    }

    @Test
    void followsTheRulesOfSignUp() {
        assertThat(change("{\"nickname\":\" \",\"fullName\":\"\",\"tag\":\"ZZ5\"}"))
                .hasStatus(HttpStatus.BAD_REQUEST);
        MvcTestResult badTag = change("{\"nickname\":\"Zidane\",\"tag\":\"Z5\"}");
        assertThat(badTag).hasStatus(HttpStatus.BAD_REQUEST);
        assertThat(badTag).bodyJson().extractingPath("$.detail").asString().startsWith("Tag must be 3");
        assertThat(change("{\"nickname\":\"" + "x".repeat(31) + "\",\"tag\":\"ZZ5\"}"))
                .hasStatus(HttpStatus.BAD_REQUEST);
    }

    @Test
    void needsALoggedInPlayer() {
        MvcTestResult anonymous = mvc.put().uri("/api/me/identity").contentType(MediaType.APPLICATION_JSON)
                .content("{\"nickname\":\"Zidane\",\"tag\":\"ZZ5\"}").exchange();

        assertThat(anonymous).hasStatus(HttpStatus.UNAUTHORIZED);
    }

    private MvcTestResult change(String json) {
        return mvc.put().uri("/api/me/identity").contentType(MediaType.APPLICATION_JSON).content(json)
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(player)).exchange();
    }

    private MvcTestResult profile(String id) {
        return mvc.get().uri("/api/players/{id}", id).header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(player))
                .exchange();
    }

    private String tagOf(String id) {
        try {
            return JsonPath.read(profile(id).getResponse().getContentAsString(), "$.tag");
        } catch (java.io.UnsupportedEncodingException e) {
            throw new IllegalStateException(e);
        }
    }
}
