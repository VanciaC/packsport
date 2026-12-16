package com.packsport.cosmetic.internal.web;

import com.jayway.jsonpath.JsonPath;
import com.packsport.TestPlayers;
import com.packsport.TestcontainersConfiguration;
import com.packsport.account.internal.service.TokenService;
import com.packsport.cosmetic.internal.model.Family;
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
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.assertj.MockMvcTester;
import org.springframework.test.web.servlet.assertj.MvcTestResult;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * End-to-end test of US-62 (#300): a badge unlocks a piece of the card's look, the player picks
 * it, everyone sees it on the card, and it goes away with the badge.
 */
@SpringBootTest
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
@Transactional
class CardRewardApiIntegrationTest {

    private static final String REWARDS = "/api/me/card-rewards?sportCode=FOOTBALL";
    private static final String LOOK = "/api/me/card-look/FOOTBALL";

    @Autowired
    private MockMvcTester mvc;

    @Autowired
    private PlayerDirectory directory;

    @Autowired
    private TokenService tokens;

    @Autowired
    private JdbcTemplate jdbc;

    private TestPlayers testPlayers;
    private String alice;
    private String bob;

    @BeforeEach
    void twoPlayers() {
        testPlayers = new TestPlayers(directory, tokens);
        List<String> players = testPlayers.create(2);
        alice = players.getFirst();
        bob = players.get(1);
    }

    @Test
    void everyoneStartsWithTheDefaultPieces() {
        MvcTestResult mine = get(alice, REWARDS);
        assertThat(mine).hasStatusOk();
        assertThat(mine).bodyJson().extractingPath("$.look.frame").isEqualTo("CLASSIC");
        assertThat(mine).bodyJson().extractingPath("$.rewards[?(@.unlocked == true)].code").asArray()
                .containsExactly("CLASSIC", "CLASSIC", "CLASSIC", "YELLOW", "RED", "SKY", "CHALK", "CLASSIC",
                        "FRAME", "BACKGROUND", "SPOTLIGHTS", "CLASSIC", "SHIELD", "HEXAGON", "MEDAL", "NONE",
                        "CLASSIC", "PLAIN", "NIGHT", "GLASS", "CLASSIC");
        assertThat(mine).bodyJson().extractingPath("$.rewards[*].isNew").asArray()
                .containsOnly(false);
        assertThat(mine).bodyJson().extractingPath("$.rewards[?(@.code == 'BLUE')].goal").asArray()
                .containsExactly("Débloquer 5 badges Régularité");
    }

    @Test
    void aSecretBadgeIsNotNamedUntilUnlocked() {
        assertThat(get(alice, REWARDS)).bodyJson().extractingPath("$.rewards[?(@.code == 'CHECKERS')].goal")
                .asArray().containsExactly("Débloquer un badge secret");
        unlock(alice, "NIL_NIL", 1);
        assertThat(get(alice, REWARDS)).bodyJson().extractingPath("$.rewards[?(@.code == 'CHECKERS')].goal")
                .asArray().containsExactly("Débloquer le badge « Le 0-0 »");
    }

    @Test
    void aNewRewardIsNewsUntilSeen() {
        unlock(alice, "FIRST_GOAL", 1);
        assertThat(get(alice, REWARDS)).bodyJson().extractingPath("$.rewards[?(@.isNew == true)].code").asArray()
                .containsExactly("NET");

        assertThat(send(mvc.put().uri("/api/me/card-rewards/seen?sportCode=FOOTBALL"), alice, ""))
                .hasStatus(HttpStatus.NO_CONTENT);

        assertThat(get(alice, REWARDS)).bodyJson().extractingPath("$.rewards[*].isNew").asArray()
                .containsOnly(false);
    }

    @Test
    void theChosenLookShowsOnTheCardForEveryone() {
        unlock(alice, "FIRST_GOAL", 1);
        // Level 3 of a badge: gold, and the two frames under it.
        unlock(alice, "MATCHES", 3);

        assertThat(change(alice, "NET", "GOLD", "CLASSIC")).hasStatus(HttpStatus.NO_CONTENT);

        for (MvcTestResult card : List.of(get(alice, card("/api/players/")), get(bob, card("/api/players/")),
                mvc.get().uri(card("/api/public/players/")).exchange())) {
            assertThat(card).hasStatusOk();
            assertThat(card).bodyJson().extractingPath("$.look.background").isEqualTo("NET");
            assertThat(card).bodyJson().extractingPath("$.look.frame").isEqualTo("GOLD");
            assertThat(card).bodyJson().extractingPath("$.look.accent").isEqualTo("CLASSIC");
        }
        // Changed again: one look per sport.
        assertThat(change(alice, "CLASSIC", "SILVER", "CLASSIC")).hasStatus(HttpStatus.NO_CONTENT);
        assertThat(get(alice, REWARDS)).bodyJson().extractingPath("$.look.frame").isEqualTo("SILVER");
    }

    /** #325: the default frame is plain, "La Classique" comes with the first match. */
    @Test
    void theFirstMatchUnlocksTheClassicFrame() {
        assertThat(change(alice, "CLASSIC", "ORIGINAL", "CLASSIC")).hasStatus(HttpStatus.BAD_REQUEST);

        unlock(alice, "FIRST_MATCH", 1);

        assertThat(change(alice, "CLASSIC", "ORIGINAL", "CLASSIC")).hasStatus(HttpStatus.NO_CONTENT);
        assertThat(get(bob, card("/api/players/"))).bodyJson().extractingPath("$.look.frame").isEqualTo("ORIGINAL");
    }

    @Test
    void aLockedOrUnknownPieceIsRefused() {
        unlock(alice, "MATCHES", 3);
        assertThat(change(alice, "CLASSIC", "DIAMOND", "CLASSIC")).hasStatus(HttpStatus.BAD_REQUEST);
        assertThat(change(alice, "NOPE", "GOLD", "CLASSIC")).hasStatus(HttpStatus.BAD_REQUEST);
        // A frame is no accent.
        assertThat(change(alice, "CLASSIC", "CLASSIC", "SILVER")).hasStatus(HttpStatus.BAD_REQUEST);
        assertThat(send(mvc.put().uri(LOOK), alice, "{\"frame\": \"GOLD\"}")).hasStatus(HttpStatus.BAD_REQUEST);
        assertThat(send(mvc.put().uri("/api/me/card-look/CHESS"), alice, look("CLASSIC", "CLASSIC", "CLASSIC")))
                .hasStatus(HttpStatus.BAD_REQUEST);
    }

    @Test
    void aLostBadgeTakesItsPieceBack() {
        unlock(alice, "FIRST_GOAL", 1);
        unlock(alice, "MATCHES", 3);
        get(alice, REWARDS);
        change(alice, "NET", "GOLD", "CLASSIC");

        jdbc.update("DELETE FROM player_badge WHERE player_id = ? AND code = 'FIRST_GOAL'", UUID.fromString(alice));

        MvcTestResult mine = get(alice, REWARDS);
        assertThat(mine).bodyJson().extractingPath("$.look.background").isEqualTo("CLASSIC");
        assertThat(mine).bodyJson().extractingPath("$.look.frame").isEqualTo("GOLD");
        assertThat(mine).bodyJson().extractingPath("$.rewards[?(@.code == 'NET')].unlocked").asArray()
                .containsExactly(false);
        assertThat(get(bob, card("/api/players/"))).bodyJson().extractingPath("$.look.background")
                .isEqualTo("CLASSIC");
    }

    /** Every condition names a badge that exists: the goals of the whole catalogue are written. */
    @Test
    void everyRewardSaysWhatItTakes() {
        List<String> goals = JsonPath.read(body(get(alice, REWARDS)), "$.rewards[*].goal");
        assertThat(goals).hasSize(83).allSatisfy(goal -> assertThat(goal).isNotBlank());
    }

    private void unlock(String player, String code, int level) {
        jdbc.update("""
                INSERT INTO player_badge (id, player_id, sport_code, code, level, unlocked_at)
                VALUES (gen_random_uuid(), ?, 'FOOTBALL', ?, ?, now())
                """, UUID.fromString(player), code, level);
    }

    private MvcTestResult change(String player, String background, String frame, String accent) {
        return send(mvc.put().uri(LOOK), player, look(background, frame, accent));
    }

    private static String look(String background, String frame, String accent) {
        return "{\"background\": \"%s\", \"frame\": \"%s\", \"accent\": \"%s\"}".formatted(background, frame,
                accent);
    }

    private String card(String path) {
        return path + alice + "/card?sportCode=FOOTBALL";
    }

    private MvcTestResult send(MockMvcTester.MockMvcRequestBuilder request, String player, String content) {
        return request.header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(player))
                .contentType(MediaType.APPLICATION_JSON)
                .content(content)
                .exchange();
    }

    private MvcTestResult get(String player, String uri) {
        return mvc.get().uri(uri).header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(player)).exchange();
    }

    private static String body(MvcTestResult result) {
        try {
            return result.getResponse().getContentAsString();
        } catch (Exception e) {
            throw new IllegalStateException(e);
        }
    }

    @Test
    void theNewPiecesSayWhatTheyTake() {
        MvcTestResult mine = get(alice, REWARDS);
        assertThat(goalOf(mine, "BLAZE")).isEqualTo(
                "Avoir 2 badges Légende en Performances, ou monter le badge « Imbattable » au niveau Légende");
        assertThat(goalOf(mine, "VINTAGE")).isEqualTo(
                "Débloquer le badge « Vieux briscard » et monter le badge « Bête de terrain » au niveau Diamant");
        assertThat(goalOf(mine, "STAR_BIRTH"))
                .isEqualTo("Débloquer le badge « Légende vivante » ou « Dans le secret »");
        assertThat(goalOf(mine, "COLD_BLOOD")).isEqualTo("Avoir 10 badges Diamant ou mieux");
        assertThat(goalOf(mine, "METAL")).isEqualTo("Avoir 5 badges Platine ou mieux");
        assertThat(goalOf(mine, "FLOCKED")).startsWith("Monter le badge");
    }

    /** #317: a feat, and the whole card it dresses, with its settings. */
    @Test
    void aMythicSetAndItsSettingsShowOnTheCard() {
        unlock(alice, "THOUSAND_GOALS", 1);

        assertThat(send(mvc.put().uri(LOOK), alice, """
                {"background": "GRAND_FINAL", "frame": "NUMBER_TEN", "accent": "RED", "aura": "NUMBER_TEN",
                 "ratingShape": "SHIELD", "ratingStyle": "HOLOGRAPHIC",
                 "settings": {"opacity": 70, "veil": false, "crest": false, "animated": false, "shirtNumber": 7,
                              "teamColour1": "#112233", "teamColour2": "#AABBCC"}}
                """)).hasStatus(HttpStatus.NO_CONTENT);

        assertThat(mvc.get().uri(card("/api/public/players/")).exchange()).bodyJson().extractingPath("$.look")
                .asMap().containsEntry("frame", "NUMBER_TEN").containsEntry("aura", "NUMBER_TEN")
                .containsEntry("ratingShape", "SHIELD").containsEntry("ratingStyle", "HOLOGRAPHIC")
                .containsEntry("settings", Map.of("opacity", 70, "veil", false, "crest", false, "animated", false,
                        "shirtNumber", 7, "teamColour1", "#112233", "teamColour2", "#AABBCC", "frameDyed", false,
                        "trend", true, "layout", "PHOTO_RIGHT"));
    }

    /** #338: free for everyone, like the other settings. */
    @Test
    void thePhotoGoesWhereThePlayerWantsItOnTheCard() {
        String look = """
                {"background": "CLASSIC", "frame": "CLASSIC", "accent": "CLASSIC", "settings": {"layout": "%s"}}
                """;
        assertThat(send(mvc.put().uri(LOOK), alice, look.formatted("PHOTO_CENTER"))).hasStatus(HttpStatus.NO_CONTENT);
        assertThat(mvc.get().uri(card("/api/public/players/")).exchange()).bodyJson()
                .extractingPath("$.look.settings.layout").isEqualTo("PHOTO_CENTER");

        assertThat(send(mvc.put().uri(LOOK), alice, look.formatted("UPSIDE_DOWN"))).hasStatus(HttpStatus.BAD_REQUEST);
    }

    /** US-74 (#336): the number is won by badges like the other pieces, the two settings are free. */
    @Test
    void aNumberIsUnlockedByABadgeAndShowsOnTheCardWithADyedFrame() {
        String look = """
                {"background": "CLASSIC", "frame": "CLASSIC", "accent": "RED", "ratingNumber": "TWO_TONE",
                 "settings": {"frameDyed": true, "trend": false}}
                """;
        assertThat(send(mvc.put().uri(LOOK), alice, look)).hasStatus(HttpStatus.BAD_REQUEST);

        unlock(alice, "MATCHES", 1);
        assertThat(send(mvc.put().uri(LOOK), alice, look)).hasStatus(HttpStatus.NO_CONTENT);

        MvcTestResult card = mvc.get().uri(card("/api/public/players/")).exchange();
        assertThat(card).bodyJson().extractingPath("$.look.ratingNumber").isEqualTo("TWO_TONE");
        assertThat(card).bodyJson().extractingPath("$.look.settings.frameDyed").isEqualTo(true);
        assertThat(card).bodyJson().extractingPath("$.look.settings.trend").isEqualTo(false);
    }

    @Test
    void anAppFromBeforeTheNewPiecesStillSavesALook() {
        assertThat(change(alice, "CLASSIC", "CLASSIC", "CLASSIC")).hasStatus(HttpStatus.NO_CONTENT);
        MvcTestResult mine = get(alice, REWARDS);
        assertThat(mine).bodyJson().extractingPath("$.look.aura").isEqualTo("CLASSIC");
        assertThat(mine).bodyJson().extractingPath("$.look.settings.opacity").isEqualTo(90);
        assertThat(mine).bodyJson().extractingPath("$.look.ratingNumber").isEqualTo("CLASSIC");
        assertThat(mine).bodyJson().extractingPath("$.look.settings.trend").isEqualTo(true);
    }

    @Test
    void aLockedAuraOrASettingOutOfRangeIsRefused() {
        assertThat(withMore("\"aura\": \"SHINY\"")).hasStatus(HttpStatus.BAD_REQUEST);
        assertThat(withMore("\"ratingStyle\": \"HOLOGRAPHIC\"")).hasStatus(HttpStatus.BAD_REQUEST);
        assertThat(withMore("\"settings\": {\"opacity\": 5}")).hasStatus(HttpStatus.BAD_REQUEST);
        assertThat(withMore("\"settings\": {\"shirtNumber\": 100}")).hasStatus(HttpStatus.BAD_REQUEST);
        assertThat(withMore("\"settings\": {\"teamColour1\": \"red\"}")).hasStatus(HttpStatus.BAD_REQUEST);
        assertThat(withMore("\"aura\": \"SPOTLIGHTS\"")).hasStatus(HttpStatus.NO_CONTENT);
    }

    /** #317: the sizes of the families are written down in this module: they must follow the catalogue. */
    @Test
    void aWholeFamilyIsAsLargeAsTheCatalogueSays() {
        MvcTestResult badges = get(alice, "/api/me/badges?sportCode=FOOTBALL");
        for (Family family : Family.values()) {
            List<Object> codes = JsonPath.read(body(badges),
                    "$[?(@.family == '" + family + "' && @.tier != 'MYTHIC')].title");
            assertThat(codes).as(family.name()).hasSize(family.size());
        }
    }

    private MvcTestResult withMore(String field) {
        return send(mvc.put().uri(LOOK), alice,
                "{\"background\": \"CLASSIC\", \"frame\": \"CLASSIC\", \"accent\": \"CLASSIC\", " + field + "}");
    }

    private static String goalOf(MvcTestResult rewards, String code) {
        List<String> goals = JsonPath.read(body(rewards), "$.rewards[?(@.code == '" + code + "')].goal");
        return goals.getFirst();
    }
}
