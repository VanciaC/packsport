package com.packsport.account.internal.web;

import com.packsport.player.PlayerProfile;

import java.util.UUID;

/** The logged-in player, as returned by GET /api/me. The apps remind them to confirm their email while {@code emailVerified} is false; {@code photoUrl} is null without a photo. */
record MeResponse(
        UUID playerId,
        String email,
        boolean emailVerified,
        String nickname,
        String fullName,
        String displayName,
        String tag,
        String handle,
        String photoUrl) {

    static MeResponse from(PlayerProfile player, String email, boolean emailVerified) {
        return new MeResponse(player.id(), email, emailVerified, player.nickname(), player.fullName(), player.displayName(),
                player.tag(), player.handle(), player.photoUrl());
    }
}
