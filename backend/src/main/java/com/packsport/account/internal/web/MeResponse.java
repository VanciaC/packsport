package com.packsport.account.internal.web;

import com.packsport.player.PlayerProfile;

import java.util.UUID;

/** The logged-in player, as returned by GET /api/me. */
record MeResponse(
        UUID playerId,
        String email,
        String nickname,
        String fullName,
        String displayName,
        String tag,
        String handle) {

    static MeResponse from(PlayerProfile player, String email) {
        return new MeResponse(player.id(), email, player.nickname(), player.fullName(), player.displayName(),
                player.tag(), player.handle());
    }
}
