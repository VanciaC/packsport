package com.packsport.player.internal.web;

import com.packsport.player.internal.model.Player;
import com.packsport.player.internal.service.PlayerService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.test.web.servlet.assertj.MockMvcTester;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.BDDMockito.given;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;

/**
 * Web slice test: only the MVC layer is started, PlayerService is mocked.
 * No database (and no Docker) needed.
 */
@WebMvcTest(PlayerController.class)
class PlayerControllerTest {

    @Autowired
    private MockMvcTester mvc;

    @MockitoBean
    private PlayerService playerService;

    @Test
    void createsPlayer() {
        Player player = persistedPlayer("Zizou");
        given(playerService.register("Zizou")).willReturn(player);

        var result = mvc.post().uri("/api/players")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"displayName": "Zizou"}
                        """)
                .exchange();

        assertThat(result).hasStatus(HttpStatus.CREATED)
                .hasHeader("Location", "http://localhost/api/players/" + player.getId());
        assertThat(result).bodyJson().extractingPath("$.id").isEqualTo(player.getId().toString());
        assertThat(result).bodyJson().extractingPath("$.displayName").isEqualTo("Zizou");
    }

    @Test
    void rejectsBlankDisplayName() {
        var result = mvc.post().uri("/api/players")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"displayName": "   "}
                        """)
                .exchange();

        assertThat(result).hasStatus(HttpStatus.BAD_REQUEST)
                .hasContentType(MediaType.APPLICATION_PROBLEM_JSON);
        verify(playerService, never()).register(any());
    }

    @Test
    void rejectsTooLongDisplayName() {
        String tooLong = "a".repeat(Player.DISPLAY_NAME_MAX_LENGTH + 1);

        var result = mvc.post().uri("/api/players")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"displayName\": \"" + tooLong + "\"}")
                .exchange();

        assertThat(result).hasStatus(HttpStatus.BAD_REQUEST);
        verify(playerService, never()).register(any());
    }

    @Test
    void mapsEntityInvariantViolationToBadRequest() {
        given(playerService.register("x"))
                .willThrow(new IllegalArgumentException("Display name must not be blank"));

        var result = mvc.post().uri("/api/players")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"displayName": "x"}
                        """)
                .exchange();

        assertThat(result).hasStatus(HttpStatus.BAD_REQUEST);
        assertThat(result).bodyJson().extractingPath("$.detail")
                .isEqualTo("Display name must not be blank");
    }

    @Test
    void listsPlayers() {
        given(playerService.findAll())
                .willReturn(List.of(persistedPlayer("Zizou"), persistedPlayer("Ronaldinho")));

        var result = mvc.get().uri("/api/players").exchange();

        assertThat(result).hasStatusOk();
        assertThat(result).bodyJson().extractingPath("$[*].displayName")
                .asArray().containsExactly("Zizou", "Ronaldinho");
    }

    @Test
    void getsPlayerById() {
        Player player = persistedPlayer("Zizou");
        given(playerService.findById(player.getId())).willReturn(Optional.of(player));

        var result = mvc.get().uri("/api/players/{id}", player.getId()).exchange();

        assertThat(result).hasStatusOk();
        assertThat(result).bodyJson().extractingPath("$.displayName").isEqualTo("Zizou");
    }

    @Test
    void returnsNotFoundForUnknownPlayer() {
        UUID unknown = UUID.randomUUID();
        given(playerService.findById(unknown)).willReturn(Optional.empty());

        var result = mvc.get().uri("/api/players/{id}", unknown).exchange();

        assertThat(result).hasStatus(HttpStatus.NOT_FOUND);
    }

    /** Simulates a player loaded from the database: JPA would have set the id. */
    private static Player persistedPlayer(String displayName) {
        Player player = new Player(displayName);
        ReflectionTestUtils.setField(player, "id", UUID.randomUUID());
        return player;
    }
}
