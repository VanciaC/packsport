package com.packsport.account.internal.web;

import com.packsport.TestPlayers;
import com.packsport.TestcontainersConfiguration;
import com.packsport.account.internal.service.TokenService;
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
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.assertj.MockMvcTester;
import org.springframework.test.web.servlet.assertj.MvcTestResult;
import org.springframework.transaction.annotation.Transactional;

import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;

/** Strong foot and favourite position end to end (US-03, #20). Each test is rolled back. */
@SpringBootTest
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
@Transactional
class MyPlayingProfileApiIntegrationTest {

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
    void aNewPlayerHasNeitherFootNorPosition() {
        MvcTestResult me = me();

        assertThat(me).bodyJson().extractingPath("$.strongFoot").isNull();
        assertThat(me).bodyJson().extractingPath("$.positions").isEqualTo(Map.of());
    }

    @Test
    void setsAndRemovesTheStrongFoot() {
        assertThat(put("/api/me/strong-foot", "{\"strongFoot\":\"LEFT\"}")).hasStatus(HttpStatus.NO_CONTENT);
        assertThat(me()).bodyJson().extractingPath("$.strongFoot").isEqualTo("LEFT");

        assertThat(put("/api/me/strong-foot", "{\"strongFoot\":null}")).hasStatus(HttpStatus.NO_CONTENT);
        assertThat(me()).bodyJson().extractingPath("$.strongFoot").isNull();
    }

    @Test
    void meGivesTheFootAndThePositions() throws Exception {
        MvcTestResult signUp = mvc.post().uri("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"foot@example.test\",\"password\":\"Strong-foot-2026!\",\"nickname\":\"Pied\"}")
                .exchange();
        String bearer = "Bearer " + JsonPath.read(signUp.getResponse().getContentAsString(), "$.accessToken");

        mvc.put().uri("/api/me/strong-foot").contentType(MediaType.APPLICATION_JSON).content("{\"strongFoot\":\"BOTH\"}")
                .header(HttpHeaders.AUTHORIZATION, bearer).exchange();
        mvc.put().uri("/api/me/positions/FOOTBALL").contentType(MediaType.APPLICATION_JSON)
                .content("{\"positionCode\":\"FORWARD\"}").header(HttpHeaders.AUTHORIZATION, bearer).exchange();

        MvcTestResult me = mvc.get().uri("/api/me").header(HttpHeaders.AUTHORIZATION, bearer).exchange();
        assertThat(me).bodyJson().extractingPath("$.strongFoot").isEqualTo("BOTH");
        assertThat(me).bodyJson().extractingPath("$.positions").isEqualTo(Map.of("FOOTBALL", "FORWARD"));
        // Shown on the card until the player hides them.
        assertThat(me).bodyJson().extractingPath("$.showPosition").isEqualTo(true);
        assertThat(me).bodyJson().extractingPath("$.showStrongFoot").isEqualTo(true);
        assertThat(me).bodyJson().extractingPath("$.showAtout").isEqualTo(true);
        assertThat(me).bodyJson().extractingPath("$.atouts").isEqualTo(Map.of());
    }

    @Test
    void sexIsNotDefinedUntilThePlayerSaysIt() {
        assertThat(me()).bodyJson().extractingPath("$.sex").isNull();

        assertThat(put("/api/me/sex", "{\"sex\":\"WOMAN\"}")).hasStatus(HttpStatus.NO_CONTENT);

        assertThat(me()).bodyJson().extractingPath("$.sex").isEqualTo("WOMAN");
    }

    @Test
    void sexCanNoLongerChangeOnceSet() {
        put("/api/me/sex", "{\"sex\":\"MAN\"}");

        assertThat(put("/api/me/sex", "{\"sex\":\"MAN\"}")).hasStatus(HttpStatus.NO_CONTENT);
        assertThat(put("/api/me/sex", "{\"sex\":\"WOMAN\"}")).hasStatus(HttpStatus.CONFLICT);
        assertThat(me()).bodyJson().extractingPath("$.sex").isEqualTo("MAN");
    }

    @Test
    void sexIsManOrWoman() {
        assertThat(put("/api/me/sex", "{\"sex\":null}")).hasStatus(HttpStatus.BAD_REQUEST);
        assertThat(put("/api/me/sex", "{\"sex\":\"OTHER\"}")).hasStatus(HttpStatus.BAD_REQUEST);
    }

    @Test
    void sexGivenAtSignUpIsOnMeButNotShownOnTheCard() throws Exception {
        MvcTestResult signUp = mvc.post().uri("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"lea@example.test\",\"password\":\"Strong-foot-2026!\",\"nickname\":\"Lea\","
                        + "\"sex\":\"WOMAN\"}")
                .exchange();
        assertThat(signUp).hasStatus(HttpStatus.CREATED);
        String bearer = "Bearer " + JsonPath.read(signUp.getResponse().getContentAsString(), "$.accessToken");

        MvcTestResult me = mvc.get().uri("/api/me").header(HttpHeaders.AUTHORIZATION, bearer).exchange();
        assertThat(me).bodyJson().extractingPath("$.sex").isEqualTo("WOMAN");
        // Set at sign-up: it can no longer change.
        MvcTestResult change = mvc.put().uri("/api/me/sex").contentType(MediaType.APPLICATION_JSON)
                .content("{\"sex\":\"MAN\"}").header(HttpHeaders.AUTHORIZATION, bearer).exchange();
        assertThat(change).hasStatus(HttpStatus.CONFLICT);
    }

    @Test
    void refusesAFootThatDoesNotExist() {
        assertThat(put("/api/me/strong-foot", "{\"strongFoot\":\"HEAD\"}")).hasStatus(HttpStatus.BAD_REQUEST);
    }

    @Test
    void setsThePositionShownOnTheCardOfThatSport() {
        assertThat(put("/api/me/positions/FOOTBALL", "{\"positionCode\":\"MIDFIELDER\"}"))
                .hasStatus(HttpStatus.NO_CONTENT);

        assertThat(me()).bodyJson().extractingPath("$.positions").isEqualTo(Map.of("FOOTBALL", "MIDFIELDER"));
        assertThat(mvc.get().uri("/api/players/{id}/card?sportCode=FOOTBALL", player)
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(player)))
                .bodyJson().extractingPath("$.position").isEqualTo("MIDFIELDER");
    }

    @Test
    void aNewPositionReplacesTheOldOne() {
        put("/api/me/positions/FOOTBALL", "{\"positionCode\":\"MIDFIELDER\"}");

        put("/api/me/positions/FOOTBALL", "{\"positionCode\":\"GOALKEEPER\"}");

        assertThat(me()).bodyJson().extractingPath("$.positions").isEqualTo(Map.of("FOOTBALL", "GOALKEEPER"));
    }

    @Test
    void removesThePosition() {
        put("/api/me/positions/FOOTBALL", "{\"positionCode\":\"MIDFIELDER\"}");

        MvcTestResult removed = mvc.delete().uri("/api/me/positions/FOOTBALL")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(player)).exchange();

        assertThat(removed).hasStatus(HttpStatus.NO_CONTENT);
        assertThat(me()).bodyJson().extractingPath("$.positions").isEqualTo(Map.of());
    }

    @Test
    void refusesAPositionTheSportDoesNotOffer() {
        MvcTestResult refused = put("/api/me/positions/FOOTBALL", "{\"positionCode\":\"POINT_GUARD\"}");

        assertThat(refused).hasStatus(HttpStatus.BAD_REQUEST);
        assertThat(refused).bodyJson().extractingPath("$.detail").isEqualTo("Unknown position POINT_GUARD in FOOTBALL");
    }

    @Test
    void refusesAMissingPositionOrAnUnknownSport() {
        assertThat(put("/api/me/positions/FOOTBALL", "{}")).hasStatus(HttpStatus.BAD_REQUEST);
        assertThat(put("/api/me/positions/CURLING", "{\"positionCode\":\"SKIP\"}")).hasStatus(HttpStatus.BAD_REQUEST);
    }

    @Test
    void theCardShowsTheStrongFootToo() {
        put("/api/me/strong-foot", "{\"strongFoot\":\"LEFT\"}");

        assertThat(card()).bodyJson().extractingPath("$.strongFoot").isEqualTo("LEFT");
    }

    @Test
    void hidingFromTheCardKeepsTheChoices() {
        put("/api/me/strong-foot", "{\"strongFoot\":\"LEFT\"}");
        put("/api/me/positions/FOOTBALL", "{\"positionCode\":\"MIDFIELDER\"}");

        MvcTestResult hidden = put("/api/me/card-display", "{\"showPosition\":false,\"showStrongFoot\":false,\"showAtout\":true}");

        assertThat(hidden).hasStatus(HttpStatus.NO_CONTENT);
        assertThat(card()).bodyJson().extractingPath("$.position").isNull();
        assertThat(card()).bodyJson().extractingPath("$.strongFoot").isNull();
        assertThat(me()).bodyJson().extractingPath("$.strongFoot").isEqualTo("LEFT");
        assertThat(me()).bodyJson().extractingPath("$.positions").isEqualTo(Map.of("FOOTBALL", "MIDFIELDER"));

        put("/api/me/card-display", "{\"showPosition\":true,\"showStrongFoot\":false,\"showAtout\":true}");
        assertThat(card()).bodyJson().extractingPath("$.position").isEqualTo("MIDFIELDER");
        assertThat(card()).bodyJson().extractingPath("$.strongFoot").isNull();
    }

    @Test
    void theCardDisplayNeedsEverySwitch() {
        assertThat(put("/api/me/card-display", "{\"showPosition\":false,\"showStrongFoot\":true}")).hasStatus(HttpStatus.BAD_REQUEST);
    }

    @Test
    void showsAStarterAtoutOnTheCard() {
        // Any of the five starter atouts, whatever the player's position.
        put("/api/me/positions/FOOTBALL", "{\"positionCode\":\"FORWARD\"}");

        MvcTestResult chosen = put("/api/me/atouts/FOOTBALL", "{\"atoutCode\":\"WALL\"}");

        assertThat(chosen).hasStatus(HttpStatus.NO_CONTENT);
        assertThat(card()).bodyJson().extractingPath("$.atout").isEqualTo("Le mur");
        assertThat(card()).bodyJson().extractingPath("$.atoutCode").isEqualTo("WALL");
    }

    @Test
    void hidingTheAtoutKeepsIt() {
        put("/api/me/atouts/FOOTBALL", "{\"atoutCode\":\"METRONOME\"}");

        put("/api/me/card-display", "{\"showPosition\":true,\"showStrongFoot\":true,\"showAtout\":false}");

        assertThat(card()).bodyJson().extractingPath("$.atout").isNull();
        put("/api/me/card-display", "{\"showPosition\":true,\"showStrongFoot\":true,\"showAtout\":true}");
        assertThat(card()).bodyJson().extractingPath("$.atout").isEqualTo("Le métronome");
    }

    @Test
    void removesTheAtout() {
        put("/api/me/atouts/FOOTBALL", "{\"atoutCode\":\"WALL\"}");

        MvcTestResult removed = mvc.delete().uri("/api/me/atouts/FOOTBALL")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(player)).exchange();

        assertThat(removed).hasStatus(HttpStatus.NO_CONTENT);
        assertThat(card()).bodyJson().extractingPath("$.atout").isNull();
    }

    @Test
    void refusesAnAtoutTheSportDoesNotHave() {
        MvcTestResult refused = put("/api/me/atouts/FOOTBALL", "{\"atoutCode\":\"SLAM_DUNK\"}");

        assertThat(refused).hasStatus(HttpStatus.BAD_REQUEST);
        assertThat(refused).bodyJson().extractingPath("$.detail").isEqualTo("Unknown atout SLAM_DUNK in FOOTBALL");
        assertThat(put("/api/me/atouts/FOOTBALL", "{}")).hasStatus(HttpStatus.BAD_REQUEST);
    }

    @Test
    void needsALoggedInPlayer() {
        MvcTestResult anonymous = mvc.put().uri("/api/me/strong-foot").contentType(MediaType.APPLICATION_JSON)
                .content("{\"strongFoot\":\"LEFT\"}").exchange();

        assertThat(anonymous).hasStatus(HttpStatus.UNAUTHORIZED);
    }

    /** The player as GET /api/players/{id} gives it: test players have no account, so no /api/me. */
    private MvcTestResult me() {
        return mvc.get().uri("/api/players/{id}", player)
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(player)).exchange();
    }

    private MvcTestResult card() {
        return mvc.get().uri("/api/players/{id}/card?sportCode=FOOTBALL", player)
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(player)).exchange();
    }

    private MvcTestResult put(String uri, String json) {
        return mvc.put().uri(uri).contentType(MediaType.APPLICATION_JSON).content(json)
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(player)).exchange();
    }
}
