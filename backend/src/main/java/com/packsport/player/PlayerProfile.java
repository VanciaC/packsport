package com.packsport.player;

import java.util.Map;
import java.util.UUID;

/**
 * What other modules need to know about a player, without the entity.
 *
 * @param nickname    null when the player only gave their real name
 * @param fullName    null when the player only gave a nickname
 * @param displayName the nickname, or the real name when there is none
 * @param tag         null for guests
 * @param handle      {@code Zizou#K7Q}, or just the name for a guest
 * @param photoUrl    the profile photo, relative to the API ({@code /api/images/...}); null if none
 * @param strongFoot  null until the player picks one (US-03)
 * @param positions   favourite position per sport, sport code to position code (US-03)
 * @param showPosition   whether the card shows the position (US-03)
 * @param showStrongFoot whether the card shows the strong foot (US-03)
 */
public record PlayerProfile(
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
        boolean showPosition,
        boolean showStrongFoot) {

    public PlayerProfile {
        positions = Map.copyOf(positions);
    }

    /** The favourite position in this sport, or null if the player picked none. */
    public String positionIn(String sportCode) {
        return positions.get(sportCode);
    }

    /** What the card of this sport shows as position: null if none or hidden. */
    public String cardPosition(String sportCode) {
        return showPosition ? positionIn(sportCode) : null;
    }

    /** What the card shows as strong foot: null if none or hidden. */
    public StrongFoot cardStrongFoot() {
        return showStrongFoot ? strongFoot : null;
    }
}
