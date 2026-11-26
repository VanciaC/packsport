package com.packsport.player.internal.web;

import com.packsport.player.internal.model.Player;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** Request body for POST /api/players. */
record CreatePlayerRequest(
        @NotBlank
        @Size(max = Player.DISPLAY_NAME_MAX_LENGTH)
        String displayName) {
}
