package com.packsport.sport.internal.web;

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

import static org.assertj.core.api.Assertions.assertThat;

/** Spec §7.11: the apps read each sport's configuration from the API. */
@SpringBootTest
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
@Transactional
class SportApiIntegrationTest {

    @Autowired
    private MockMvcTester mvc;

    @Autowired
    private PlayerDirectory directory;

    @Autowired
    private TokenService tokens;

    private String bearer;

    @BeforeEach
    void logIn() {
        TestPlayers players = new TestPlayers(directory, tokens);
        bearer = players.bearer(players.create("Zizou"));
    }

    @Test
    void listsTheActiveSports() {
        MvcTestResult result = mvc.get().uri("/api/sports").header(HttpHeaders.AUTHORIZATION, bearer).exchange();

        assertThat(result).hasStatusOk();
        assertThat(result).bodyJson().extractingPath("$[*].code").asArray().contains("FOOTBALL");
    }

    @Test
    void describesFootball() {
        MvcTestResult result = mvc.get().uri("/api/sports/FOOTBALL").header(HttpHeaders.AUTHORIZATION, bearer).exchange();

        assertThat(result).hasStatusOk();
        assertThat(result).bodyJson().extractingPath("$.playersPerSide").isEqualTo(5);
        assertThat(result).bodyJson().extractingPath("$.formats").asArray().containsExactly(5, 7, 8, 11);
        assertThat(result).bodyJson().extractingPath("$.positions[*].code").asArray()
                .containsExactly("GOALKEEPER", "DEFENDER", "MIDFIELDER", "FORWARD", "VERSATILE");
        assertThat(result).bodyJson().extractingPath("$.atouts[*].code").asArray()
                .containsExactly("LAST_LINE", "WALL", "METRONOME", "POACHER", "SWISS_KNIFE",
                        "LOYAL", "GLOBE_TROTTER", "PLAYMAKER", "WELL_KNOWN", "HARD_WORK", "LUCID");
        // Display order: the six radar categories, then fair play, kept off the radar.
        assertThat(result).bodyJson().extractingPath("$.ratingCategories[*].code").asArray()
                .containsExactly("SPEED", "TECHNIQUE", "PASSING", "SHOOTING", "DEFENDING", "TEAMWORK", "FAIR_PLAY");
        assertThat(result).bodyJson().extractingPath("$.ratingCategories[6].inRadar").isEqualTo(false);
        assertThat(result).bodyJson().extractingPath("$.stats[*].code").asArray().containsExactly("GOALS", "ASSISTS");
    }

    @Test
    void unknownSportIsNotFound() {
        assertThat(mvc.get().uri("/api/sports/CURLING").header(HttpHeaders.AUTHORIZATION, bearer).exchange())
                .hasStatus(HttpStatus.NOT_FOUND);
    }

    @Test
    void needsALoggedInPlayer() {
        assertThat(mvc.get().uri("/api/sports").exchange()).hasStatus(HttpStatus.UNAUTHORIZED);
    }
}
