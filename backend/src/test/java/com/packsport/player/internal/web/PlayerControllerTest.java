package com.packsport.player.internal.web;

import com.packsport.player.PlayerDirectory;
import com.packsport.player.internal.model.Player;
import com.packsport.player.internal.service.PlayerService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.http.HttpStatus;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.test.web.servlet.assertj.MockMvcTester;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.BDDMockito.given;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;

/**
 * Web slice test: only the MVC layer is started, PlayerService is mocked. PlayerDirectory too: the
 * {@code @CurrentPlayer} resolver asks it whether the player deleted their account (US-06).
 * No database (and no Docker) needed. {@code jwt()} stands for a logged-in player.
 */
@WebMvcTest(PlayerController.class)
class PlayerControllerTest {

    @Autowired
    private MockMvcTester mvc;

    @MockitoBean
    private PlayerService playerService;

    @MockitoBean
    private PlayerDirectory playerDirectory;

    @Test
    void listsPlayers() {
        given(playerService.findAll())
                .willReturn(List.of(persisted(Player.withAccount("Zizou", null, "K7Q")), persisted(Player.guest("Karim"))));

        var result = mvc.get().uri("/api/players").with(jwt()).exchange();

        assertThat(result).hasStatusOk();
        assertThat(result).bodyJson().extractingPath("$[*].handle").asArray().containsExactly("Zizou#K7Q", "Karim");
        assertThat(result).bodyJson().extractingPath("$[1].tag").isNull();
    }

    @Test
    void returnsPlayerById() {
        Player player = persisted(Player.withAccount(null, "Karim Benali", "X2P"));
        given(playerService.findById(player.getId())).willReturn(Optional.of(player));

        var result = mvc.get().uri("/api/players/{id}", player.getId()).with(jwt()).exchange();

        assertThat(result).hasStatusOk();
        assertThat(result).bodyJson().extractingPath("$.nickname").isNull();
        assertThat(result).bodyJson().extractingPath("$.fullName").isEqualTo("Karim Benali");
        assertThat(result).bodyJson().extractingPath("$.displayName").isEqualTo("Karim Benali");
        assertThat(result).bodyJson().extractingPath("$.handle").isEqualTo("Karim Benali#X2P");
    }

    @Test
    void unknownPlayerIsNotFound() {
        UUID unknown = UUID.randomUUID();
        given(playerService.findById(unknown)).willReturn(Optional.empty());

        assertThat(mvc.get().uri("/api/players/{id}", unknown).with(jwt()).exchange())
                .hasStatus(HttpStatus.NOT_FOUND);
    }

    @Test
    void requiresALoggedInPlayer() {
        assertThat(mvc.get().uri("/api/players").exchange()).hasStatus(HttpStatus.UNAUTHORIZED);
    }

    /** Simulates a player loaded from the database: JPA would have set the id. */
    private static Player persisted(Player player) {
        ReflectionTestUtils.setField(player, "id", UUID.randomUUID());
        return player;
    }
}
