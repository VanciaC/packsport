package com.packsport.player.internal.web;

import com.packsport.media.ImageLibrary;
import com.packsport.player.StrongFoot;
import com.packsport.player.internal.model.Player;
import com.packsport.player.Sex;

import java.time.Instant;
import java.util.Map;
import java.util.UUID;

/**
 * JSON representation of a player returned by the API. {@code nickname} or
 * {@code fullName} may be null, never both; {@code tag} is null for guests; {@code photoUrl}
 * is null without a photo, else relative to the API. {@code strongFoot} is null until chosen;
 * {@code positions} maps a sport code to the favourite position in it (US-03); {@code sex} is
 * null while not defined (#183).
 */
record PlayerResponse(
        UUID id,
        String nickname,
        String fullName,
        String displayName,
        String tag,
        String handle,
        boolean guest,
        String photoUrl,
        StrongFoot strongFoot,
        Map<String, String> positions,
        Sex sex,
        Instant createdAt) {

    static PlayerResponse from(Player player) {
        return new PlayerResponse(player.getId(), player.getNickname(), player.getFullName(),
                player.getDisplayName(), player.getTag(), player.getHandle(), player.isGuest(),
                ImageLibrary.urlOf(player.getPhotoImageId()), player.getStrongFoot(), player.getPositions(),
                player.getSex(), player.getCreatedAt());
    }
}
