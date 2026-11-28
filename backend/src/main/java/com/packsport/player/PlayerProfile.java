package com.packsport.player;

import java.util.UUID;

/**
 * What other modules need to know about a player, without the entity.
 *
 * @param nickname    null when the player only gave their real name
 * @param fullName    null when the player only gave a nickname
 * @param displayName the nickname, or the real name when there is none
 * @param tag         null for guests
 * @param handle      {@code Zizou#K7Q}, or just the name for a guest
 */
public record PlayerProfile(
        UUID id,
        String nickname,
        String fullName,
        String displayName,
        String tag,
        String handle,
        boolean guest) {
}
