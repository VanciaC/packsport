package com.packsport.badge.internal.web;

import com.jayway.jsonpath.JsonPath;
import com.packsport.TestFriends;
import com.packsport.TestPlayers;
import com.packsport.TestcontainersConfiguration;
import com.packsport.account.internal.service.TokenService;
import com.packsport.player.PlayerDirectory;
import com.packsport.player.UnlockedAtouts;
import jakarta.persistence.EntityManager;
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

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * End-to-end test of US-35 (#56): a validated match unlocks badges, seen once looked at; a
 * player's profile shows what they unlocked; a badge with a title unlocks it as an atout (US-56).
 */
@SpringBootTest
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
@Transactional
class BadgeApiIntegrationTest {

    @Autowired
    private MockMvcTester mvc;

    @Autowired
    private PlayerDirectory directory;

    @Autowired
    private TokenService tokens;

    @Autowired
    private JdbcTemplate jdbc;

    @Autowired
    private EntityManager entityManager;

    @Autowired
    private UnlockedAtouts unlockedAtouts;

    private TestPlayers testPlayers;
    private String alice;
    private String bob;
    private String match;

    @BeforeEach
    void playAMatch() {
        testPlayers = new TestPlayers(directory, tokens);
        List<String> players = testPlayers.create(10);
        alice = players.getFirst();
        bob = players.get(1);
        new TestFriends(jdbc).befriend(alice, players);
        MvcTestResult created = send(mvc.post().uri("/api/matches"), alice, """
                {"sportCode": "FOOTBALL", "playedAt": "%s",
                 "sideA": {"playerIds": %s}, "sideB": {"playerIds": %s}}
                """.formatted(Instant.now().minus(1, ChronoUnit.DAYS), json(players.subList(0, 5)),
                json(players.subList(5, 10))));
        assertThat(created).hasStatus(HttpStatus.CREATED);
        match = JsonPath.read(body(created), "$.id");
        assertThat(send(mvc.put().uri("/api/matches/" + match + "/score"), alice,
                "{\"periods\": [{\"sideA\": 6, \"sideB\": 1}]}")).hasStatusOk();
        assertThat(send(mvc.put().uri("/api/matches/" + match + "/players/" + alice + "/stats"), alice,
                "{\"stats\": {\"GOALS\": 0, \"ASSISTS\": 5}}")).hasStatusOk();
    }

    @Test
    void aMatchCountsOnceValidated() {
        MvcTestResult before = get(alice, "/api/me/badges?sportCode=FOOTBALL");
        assertThat(before).hasStatusOk();
        assertThat(before).bodyJson().extractingPath("$[?(@.code == 'FIRST_MATCH')].level").asArray()
                .containsExactly(0);

        validate();

        MvcTestResult after = get(alice, "/api/me/badges?sportCode=FOOTBALL");
        assertThat(after).bodyJson().extractingPath("$[?(@.code == 'FIRST_MATCH')].level").asArray()
                .containsExactly(1);
        assertThat(after).bodyJson().extractingPath("$[?(@.code == 'FIRST_MATCH')].isNew").asArray()
                .containsExactly(true);
        assertThat(after).bodyJson().extractingPath("$[?(@.code == 'PLAYMAKER')].atout").asArray()
                .containsExactly("PLAYMAKER");
        assertThat(after).bodyJson().extractingPath("$[?(@.code == 'CLEAN_SHEET')].level").asArray()
                .containsExactly(0);
        // Where Alice stands on the way to 10 matches, with its metal still to come.
        assertThat(after).bodyJson().extractingPath("$[?(@.code == 'MATCHES')].measure").asArray()
                .containsExactly(1);
        assertThat(after).bodyJson().extractingPath("$[?(@.code == 'MATCHES')].next").asArray()
                .containsExactly(10);
        assertThat(after).bodyJson().extractingPath("$[?(@.code == 'MATCHES')].goal").asArray()
                .containsExactly("Jouer 10 matchs");
        // Progression comes first (spec §5).
        assertThat(after).bodyJson().extractingPath("$[0].family").isEqualTo("PROGRESSION");
    }

    @Test
    void aSecretBadgeShowsNothingOfItselfUntilUnlocked() {
        MvcTestResult badges = get(alice, "/api/me/badges?sportCode=FOOTBALL");
        assertThat(badges).bodyJson().extractingPath("$[?(@.secret == true)].title").asArray()
                .hasSize(11).containsOnly("Badge secret");
        assertThat(badges).bodyJson().extractingPath("$[?(@.secret == true)].code").asArray()
                .containsOnlyNulls();
    }

    @Test
    void anUnlockedBadgeSaysWhyAndCommentsIt() {
        validate();

        MvcTestResult mine = get(alice, "/api/me/badges?sportCode=FOOTBALL");
        assertThat(mine).bodyJson().extractingPath("$[?(@.code == 'FIRST_MATCH')].reason").asArray()
                .containsExactly("Tu as joué ton premier match validé.");
        assertThat(mine).bodyJson().extractingPath("$[?(@.code == 'FIRST_MATCH')].comment").asArray()
                .doesNotContainNull();
        // Nothing before it is unlocked: a secret badge would give itself away.
        assertThat(mine).bodyJson().extractingPath("$[?(@.level == 0)].reason").asArray().containsOnlyNulls();
        assertThat(mine).bodyJson().extractingPath("$[?(@.level == 0)].comment").asArray().containsOnlyNulls();
        // It speaks to the player: not to who visits their profile.
        assertThat(mvc.get().uri("/api/public/players/" + alice + "/badges?sportCode=FOOTBALL").exchange())
                .bodyJson().extractingPath("$[*].reason").asArray().containsOnlyNulls();
    }

    @Test
    void aFeatIsMythicAndSaysHowFarItIs() {
        validate();

        MvcTestResult mine = get(alice, "/api/me/badges?sportCode=FOOTBALL");
        assertThat(mine).bodyJson().extractingPath("$[?(@.code == 'IMMORTAL')].tier").asArray()
                .containsExactly("MYTHIC");
        assertThat(mine).bodyJson().extractingPath("$[?(@.code == 'IMMORTAL')].level").asArray().containsExactly(0);
        assertThat(mine).bodyJson().extractingPath("$[?(@.code == 'IMMORTAL')].measure").asArray()
                .containsExactly(1);
        assertThat(mine).bodyJson().extractingPath("$[?(@.code == 'IMMORTAL')].next").asArray()
                .containsExactly(1000);
        // Nothing of a feat not reached on the profile.
        assertThat(mvc.get().uri("/api/public/players/" + alice + "/badges?sportCode=FOOTBALL").exchange())
                .bodyJson().extractingPath("$[*].code").asArray().doesNotContain("IMMORTAL");
    }

    @Test
    void aBadgeSaysHowRareItIsOnceThereAreEnoughPlayers() {
        validate();
        // Ten players at most have badges: a share would say nothing.
        assertThat(get(alice, "/api/me/badges?sportCode=FOOTBALL")).bodyJson().extractingPath("$[*].share")
                .asArray().containsOnlyNulls();

        List<String> others = testPlayers.create(39);
        // JPA still holds the new players: write them before plain SQL refers to them.
        entityManager.flush();
        for (String player : others) {
            jdbc.update("INSERT INTO player_badge (id, player_id, sport_code, code, level, unlocked_at) "
                    + "VALUES (?, ?, 'FOOTBALL', 'MATCHES', 6, now())", UUID.randomUUID(), UUID.fromString(player));
        }

        MvcTestResult mine = get(alice, "/api/me/badges?sportCode=FOOTBALL");
        // Alice alone out of 40; the 39 others out of 40, whatever their level; nobody.
        assertThat(mine).bodyJson().extractingPath("$[?(@.code == 'FIRST_MATCH')].share").asArray()
                .containsExactly(2.5);
        assertThat(mine).bodyJson().extractingPath("$[?(@.code == 'MATCHES')].share").asArray()
                .containsExactly(97.5);
        assertThat(mine).bodyJson().extractingPath("$[?(@.code == 'IMMORTAL')].share").asArray()
                .containsExactly(0.0);
        // A secret badge tells nothing of itself.
        assertThat(mine).bodyJson().extractingPath("$[?(@.title == 'Badge secret')].share").asArray()
                .containsOnlyNulls();
    }

    @Test
    void lookingAtThemMakesThemSeen() {
        validate();
        get(alice, "/api/me/badges?sportCode=FOOTBALL");

        assertThat(mvc.put().uri("/api/me/badges/seen?sportCode=FOOTBALL")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(alice)).exchange())
                .hasStatus(HttpStatus.NO_CONTENT);

        assertThat(get(alice, "/api/me/badges?sportCode=FOOTBALL")).bodyJson()
                .extractingPath("$[?(@.code == 'FIRST_MATCH')].isNew").asArray().containsExactly(false);
    }

    @Test
    void aProfileShowsOnlyWhatThePlayerUnlocked() {
        validate();

        MvcTestResult showcase = mvc.get().uri("/api/public/players/" + alice + "/badges?sportCode=FOOTBALL")
                .exchange();

        assertThat(showcase).hasStatusOk();
        assertThat(showcase).bodyJson().extractingPath("$[*].code").asArray()
                .contains("FIRST_MATCH", "PLAYMAKER")
                .doesNotContain("MATCHES", "CLEAN_SHEET");
        assertThat(showcase).bodyJson().extractingPath("$[*].measure").asArray().containsOnlyNulls();
        assertThat(mvc.get().uri("/api/public/players/" + UUID.randomUUID() + "/badges?sportCode=FOOTBALL")
                .exchange()).hasStatus(HttpStatus.NOT_FOUND);
    }

    @Test
    void aBadgeWithATitleUnlocksItAsAnAtout() {
        validate();
        get(alice, "/api/me/badges?sportCode=FOOTBALL");
        get(bob, "/api/me/badges?sportCode=FOOTBALL");
        // What GET /api/me lists under unlockedAtouts.
        assertThat(unlockedAtouts.of(UUID.fromString(alice), "FOOTBALL")).containsExactly("PLAYMAKER");
        assertThat(unlockedAtouts.of(UUID.fromString(bob), "FOOTBALL")).isEmpty();

        assertThat(send(mvc.put().uri("/api/me/atouts/FOOTBALL"), alice, "{\"atoutCode\": \"PLAYMAKER\"}"))
                .hasStatus2xxSuccessful();
        // #317: it comes from a badge, whose crest the card shows too.
        MvcTestResult card = get(alice, "/api/players/" + alice + "/card?sportCode=FOOTBALL");
        assertThat(card).bodyJson().extractingPath("$.atoutBadge").isEqualTo("PLAYMAKER");
        assertThat(card).bodyJson().extractingPath("$.atoutFamily").isEqualTo("PERFORMANCE");
        // Bob did not give 5 assists.
        assertThat(send(mvc.put().uri("/api/me/atouts/FOOTBALL"), bob, "{\"atoutCode\": \"PLAYMAKER\"}"))
                .hasStatus(HttpStatus.BAD_REQUEST);
    }

    @Test
    void anUnlockedBadgeIsTheCardTitleWithItsTier() {
        validate();
        MvcTestResult mine = get(alice, "/api/me/badges?sportCode=FOOTBALL");
        // A badge with levels Alice reached (a first win, a first match…), and one without.
        List<String> tiered = JsonPath.read(body(mine), "$[?(@.level > 0 && @.tier != null)].code");
        List<String> tiers = JsonPath.read(body(mine), "$[?(@.level > 0 && @.tier != null)].tier");
        List<String> titles = JsonPath.read(body(mine), "$[?(@.level > 0 && @.tier != null)].title");
        assertThat(tiered).isNotEmpty();

        assertThat(send(mvc.put().uri("/api/me/atouts/FOOTBALL"), alice,
                "{\"atoutCode\": \"badge:%s\"}".formatted(tiered.getFirst()))).hasStatus2xxSuccessful();
        MvcTestResult card = get(alice, "/api/players/" + alice + "/card?sportCode=FOOTBALL");
        assertThat(card).hasStatusOk();
        assertThat(card).bodyJson().extractingPath("$.atout").isEqualTo(titles.getFirst());
        assertThat(card).bodyJson().extractingPath("$.atoutTier").isEqualTo(tiers.getFirst());
        // #317: what the crest on the frame is drawn from.
        assertThat(card).bodyJson().extractingPath("$.atoutBadge").asString().isNotBlank();
        assertThat(card).bodyJson().extractingPath("$.atoutFamily").asString().isNotBlank();
        // The same title on the public card.
        assertThat(mvc.get().uri("/api/public/players/" + alice + "/card?sportCode=FOOTBALL").exchange())
                .bodyJson().extractingPath("$.atoutTier").isEqualTo(tiers.getFirst());

        // An atout has no tier.
        assertThat(send(mvc.put().uri("/api/me/atouts/FOOTBALL"), alice, "{\"atoutCode\": \"WALL\"}"))
                .hasStatus2xxSuccessful();
        MvcTestResult wall = get(alice, "/api/players/" + alice + "/card?sportCode=FOOTBALL");
        assertThat(wall).bodyJson().extractingPath("$.atoutTier").isNull();
        // And no crest: no badge gives this one.
        assertThat(wall).bodyJson().extractingPath("$.atoutBadge").isNull();
    }

    @Test
    void aBadgeTitleMustBeUnlocked() {
        validate();
        get(bob, "/api/me/badges?sportCode=FOOTBALL");
        // Bob did not give 5 assists; nobody has a badge that does not exist.
        assertThat(send(mvc.put().uri("/api/me/atouts/FOOTBALL"), bob, "{\"atoutCode\": \"badge:PLAYMAKER\"}"))
                .hasStatus(HttpStatus.BAD_REQUEST);
        assertThat(send(mvc.put().uri("/api/me/atouts/FOOTBALL"), bob, "{\"atoutCode\": \"badge:NOPE\"}"))
                .hasStatus(HttpStatus.BAD_REQUEST);
        assertThat(send(mvc.put().uri("/api/me/atouts/FOOTBALL"), bob, "{\"atoutCode\": \"badge:\"}"))
                .hasStatus(HttpStatus.BAD_REQUEST);
    }

    private void validate() {
        assertThat(mvc.post().uri("/api/matches/" + match + "/validation")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(alice)).exchange()).hasStatus2xxSuccessful();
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

    private static String json(List<String> ids) {
        return ids.stream().map(id -> "\"" + id + "\"").collect(Collectors.joining(", ", "[", "]"));
    }
}
