package com.packsport.cosmetic.internal.web;

import com.jayway.jsonpath.JsonPath;
import com.packsport.TestPlayers;
import com.packsport.TestcontainersConfiguration;
import com.packsport.account.internal.service.TokenService;
import com.packsport.player.PlayerDirectory;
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

import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

/** End-to-end test of US-67 (#320): keep the cards I composed, and the pieces I like. */
@SpringBootTest
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
@Transactional
class CardFavouriteApiIntegrationTest {

    private static final String FAVOURITES = "/api/me/card-favourites/FOOTBALL";

    @Autowired
    private MockMvcTester mvc;

    @Autowired
    private PlayerDirectory directory;

    @Autowired
    private TokenService tokens;

    @Autowired
    private JdbcTemplate jdbc;

    @Autowired
    private EntityManager entities;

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
    void aKeptCardComesBackWithItsLookAndItsTitleUntilRemoved() throws Exception {
        MvcTestResult kept = keep(alice, "SKY", "\"WALL\"");
        assertThat(kept).hasStatus(HttpStatus.CREATED);
        String id = JsonPath.read(kept.getResponse().getContentAsString(), "$.id");

        MvcTestResult mine = send(mvc.get().uri(FAVOURITES), alice);
        assertThat(mine).hasStatusOk();
        assertThat(mine).bodyJson().extractingPath("$.cards[0].look.accent").isEqualTo("SKY");
        assertThat(mine).bodyJson().extractingPath("$.cards[0].look.settings.shirtNumber").isEqualTo(7);
        assertThat(mine).bodyJson().extractingPath("$.cards[0].look.settings.frameDyed").isEqualTo(true);
        assertThat(mine).bodyJson().extractingPath("$.cards[0].look.settings.layout").isEqualTo("PHOTO_LEFT");
        assertThat(mine).bodyJson().extractingPath("$.cards[0].titleCode").isEqualTo("WALL");
        assertThat(send(mvc.get().uri(FAVOURITES), bob)).bodyJson().extractingPath("$.cards").asArray().isEmpty();

        // Nobody removes the card of another.
        assertThat(send(mvc.delete().uri(FAVOURITES + "/cards/" + id), bob)).hasStatus(HttpStatus.NO_CONTENT);
        assertThat(cardCount(alice)).isEqualTo(1);
        assertThat(send(mvc.delete().uri(FAVOURITES + "/cards/" + id), alice)).hasStatus(HttpStatus.NO_CONTENT);
        assertThat(cardCount(alice)).isZero();
    }

    @Test
    void theSameCardIsKeptOnceAndTwelveAtMost() {
        keep(alice, "SKY", "null");
        assertThat(keep(alice, "SKY", "null")).hasStatus(HttpStatus.CREATED);
        assertThat(cardCount(alice)).isEqualTo(1);

        for (int i = 1; i < 12; i++) {
            assertThat(keep(alice, "SKY", "\"TITLE_" + i + "\"")).hasStatus(HttpStatus.CREATED);
        }
        assertThat(keep(alice, "RED", "null")).hasStatus(HttpStatus.CONFLICT);
        // One already kept is no new one.
        assertThat(keep(alice, "SKY", "null")).hasStatus(HttpStatus.CREATED);
        assertThat(cardCount(alice)).isEqualTo(12);
    }

    @Test
    void aCardWithALockedPieceIsRefused() {
        assertThat(keep(alice, "BLUE", "null")).hasStatus(HttpStatus.BAD_REQUEST);
        assertThat(send(mvc.post().uri(FAVOURITES + "/cards"), alice, "{}")).hasStatus(HttpStatus.BAD_REQUEST);
        assertThat(send(mvc.get().uri("/api/me/card-favourites/CHESS"), alice)).hasStatus(HttpStatus.BAD_REQUEST);
    }

    /** A piece renamed or removed from the catalogue, or lost with its badge. */
    @Test
    void aPieceThatIsGoneIsReplacedByTheDefaultOne() {
        keep(alice, "SKY", "null");
        like(alice, "AURA/SPOTLIGHTS");
        sync();
        jdbc.update("UPDATE player_favourite_card SET frame = 'GONE'");
        jdbc.update("UPDATE player_liked_piece SET code = 'GONE'");

        MvcTestResult mine = send(mvc.get().uri(FAVOURITES), alice);
        assertThat(mine).bodyJson().extractingPath("$.cards[0].look.frame").isEqualTo("CLASSIC");
        assertThat(mine).bodyJson().extractingPath("$.cards[0].look.accent").isEqualTo("SKY");
        assertThat(mine).bodyJson().extractingPath("$.pieces").asArray().isEmpty();
    }

    @Test
    void aPieceIsLikedOnceLockedOrNotAndUnliked() {
        assertThat(like(alice, "FRAME/GOLD")).hasStatus(HttpStatus.NO_CONTENT);
        assertThat(like(alice, "FRAME/GOLD")).hasStatus(HttpStatus.NO_CONTENT);
        MvcTestResult mine = send(mvc.get().uri(FAVOURITES), alice);
        assertThat(mine).bodyJson().extractingPath("$.pieces[*].kind").asArray().containsExactly("FRAME");
        assertThat(mine).bodyJson().extractingPath("$.pieces[*].code").asArray().containsExactly("GOLD");

        assertThat(send(mvc.delete().uri(FAVOURITES + "/pieces/FRAME/GOLD"), alice)).hasStatus(HttpStatus.NO_CONTENT);
        assertThat(send(mvc.get().uri(FAVOURITES), alice)).bodyJson().extractingPath("$.pieces").asArray().isEmpty();

        assertThat(like(alice, "RATING_NUMBER/METAL")).hasStatus(HttpStatus.NO_CONTENT);
        assertThat(like(alice, "FRAME/NOPE")).hasStatus(HttpStatus.BAD_REQUEST);
        assertThat(like(alice, "HAT/GOLD")).hasStatus(HttpStatus.BAD_REQUEST);
    }

    private MvcTestResult keep(String player, String accent, String title) {
        return send(mvc.post().uri(FAVOURITES + "/cards"), player, """
                {"look": {"background": "CLASSIC", "frame": "CLASSIC", "accent": "%s",
                          "settings": {"shirtNumber": 7, "frameDyed": true, "layout": "PHOTO_LEFT"}},
                 "titleCode": %s}
                """.formatted(accent, title));
    }

    private MvcTestResult like(String player, String piece) {
        return send(mvc.put().uri(FAVOURITES + "/pieces/" + piece), player);
    }

    /** The test is one transaction: what JPA holds is written, then read again from the database. */
    private void sync() {
        entities.flush();
        entities.clear();
    }

    private int cardCount(String player) {
        sync();
        return jdbc.queryForObject("SELECT count(*) FROM player_favourite_card WHERE player_id = ?", Integer.class,
                UUID.fromString(player));
    }

    private MvcTestResult send(MockMvcTester.MockMvcRequestBuilder request, String player) {
        return send(request, player, "");
    }

    private MvcTestResult send(MockMvcTester.MockMvcRequestBuilder request, String player, String content) {
        return request.header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(player))
                .contentType(MediaType.APPLICATION_JSON)
                .content(content)
                .exchange();
    }
}
