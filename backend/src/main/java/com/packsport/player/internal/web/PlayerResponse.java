package com.packsport.player.internal.web;

import com.packsport.player.internal.model.Player;

import java.time.Instant;
import java.util.UUID;

/** JSON representation of a player returned by the API. */
record PlayerResponse(UUID id, String displayName, boolean guest, Instant createdAt) {

    static PlayerResponse from(Player player) {
        return new PlayerResponse(player.getId(), player.getDisplayName(), player.isGuest(), player.getCreatedAt());
    }
}
