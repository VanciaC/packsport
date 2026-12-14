package com.packsport.player;

import java.util.Set;
import java.util.UUID;

/**
 * US-56, #56: the atouts a player unlocked with their badges, beyond the starter ones open to
 * everyone. The badge module implements it, so the player module does not depend on it (as the
 * team module implements the match module's ports).
 */
public interface UnlockedAtouts {

    /** The codes of the atouts the player unlocked in a sport. */
    Set<String> of(UUID playerId, String sportCode);
}
