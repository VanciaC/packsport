package com.packsport.notification.internal.web;

import com.packsport.TestPlayers;
import com.packsport.TestcontainersConfiguration;
import com.packsport.account.internal.service.TokenService;
import com.packsport.player.PlayerDeleting;
import com.packsport.player.PlayerDirectory;
import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.assertj.MockMvcTester;
import org.springframework.test.web.servlet.assertj.MvcTestResult;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

/** #394: "Marquer comme fait" on a news row, kept per player for every device. Rolled back. */
@SpringBootTest
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
@Transactional
class MyNewsDoneApiIntegrationTest {

    @Autowired
    private MockMvcTester mvc;

    @Autowired
    private PlayerDirectory directory;

    @Autowired
    private TokenService tokens;

    @Autowired
    private ApplicationEventPublisher events;

    /** The players are written before the plain SQL inserts that point to them. */
    @Autowired
    private EntityManager entityManager;

    private TestPlayers players;
    private String zizou;
    private final String match = UUID.randomUUID().toString();

    @BeforeEach
    void setUp() {
        players = new TestPlayers(directory, tokens);
        zizou = players.create("Zizou");
        entityManager.flush();
    }

    @Test
    void aRowMarkedDoneIsListedOnceForThePlayerOnly() {
        assertThat(mark(zizou, "rate:" + match)).hasStatus(HttpStatus.NO_CONTENT);
        assertThat(mark(zizou, "rate:" + match)).as("again").hasStatus(HttpStatus.NO_CONTENT);
        assertThat(mark(zizou, "stats:" + match + ":B")).hasStatus(HttpStatus.NO_CONTENT);

        assertThat(done(zizou)).bodyJson().extractingPath("$.keys")
                .asArray().containsExactlyInAnyOrder("rate:" + match, "stats:" + match + ":B");
        String titi = players.create("Titi");
        assertThat(done(titi)).bodyJson().extractingPath("$.keys").asArray().isEmpty();
    }

    @Test
    void aNewEventHasANewKey() {
        mark(zizou, "declarations:" + match + ":1766160000000");

        assertThat(done(zizou)).bodyJson().extractingPath("$.keys").asArray()
                .containsExactly("declarations:" + match + ":1766160000000")
                .doesNotContain("declarations:" + match + ":1766163600000");
    }

    @Test
    void refusesAKeyNoRowHas() {
        // An answer keeps its own buttons; anything else is no row of a panel.
        assertThat(mark(zizou, "challenge:" + match)).hasStatus(HttpStatus.BAD_REQUEST);
        assertThat(mark(zizou, "rate:not-a-match")).hasStatus(HttpStatus.BAD_REQUEST);
        assertThat(mark(zizou, "stats:" + match + ":C")).hasStatus(HttpStatus.BAD_REQUEST);
        assertThat(mark(zizou, "declarations:" + match)).as("without the time").hasStatus(HttpStatus.BAD_REQUEST);
        assertThat(done(zizou)).bodyJson().extractingPath("$.keys").asArray().isEmpty();
    }

    @Test
    void nothingIsLeftOnceTheAccountIsDeleted() {
        mark(zizou, "score:" + match);

        events.publishEvent(new PlayerDeleting(UUID.fromString(zizou)));

        assertThat(done(zizou)).bodyJson().extractingPath("$.keys").asArray().isEmpty();
    }

    @Test
    void needsToBeLoggedIn() {
        assertThat(mvc.get().uri("/api/me/news/done").exchange()).hasStatus(HttpStatus.UNAUTHORIZED);
        assertThat(mvc.post().uri("/api/me/news/done").contentType(MediaType.APPLICATION_JSON)
                .content("{\"key\": \"rate:" + match + "\"}").exchange()).hasStatus(HttpStatus.UNAUTHORIZED);
    }

    private MvcTestResult mark(String player, String key) {
        return mvc.post().uri("/api/me/news/done")
                .header(HttpHeaders.AUTHORIZATION, players.bearer(player))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"key\": \"%s\"}".formatted(key))
                .exchange();
    }

    private MvcTestResult done(String player) {
        return mvc.get().uri("/api/me/news/done").header(HttpHeaders.AUTHORIZATION, players.bearer(player)).exchange();
    }
}
