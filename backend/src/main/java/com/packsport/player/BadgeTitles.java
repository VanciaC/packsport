package com.packsport.player;

import java.util.Map;
import java.util.Optional;
import java.util.UUID;

/**
 * #307: a badge the player unlocked, shown as the title of their card (the "atout" line, US-56).
 * It is stored as an atout code, the badge's code after {@link #PREFIX}: {@code badge:PEAK}.
 * The badge module implements it, so neither this module nor the rating module depends on it.
 */
public interface BadgeTitles {

    /** What starts the atout code of a badge title. */
    String PREFIX = "badge:";

    /** The title of a badge the player unlocked in a sport; empty if they have not unlocked it. */
    Optional<BadgeTitle> of(UUID playerId, String sportCode, String badgeCode);

    /**
     * The same for several players at once (#331), read together.
     *
     * @param badgeCodes the badge each player shows, by player id
     * @return the titles by player id; a player who has not unlocked their badge is left out
     */
    Map<UUID, BadgeTitle> ofPlayers(Map<UUID, String> badgeCodes, String sportCode);

    /** The badge's code in an atout code, if it names a badge: {@code badge:PEAK} → PEAK. */
    static Optional<String> badgeCode(String atoutCode) {
        return atoutCode != null && atoutCode.startsWith(PREFIX) && atoutCode.length() > PREFIX.length()
                ? Optional.of(atoutCode.substring(PREFIX.length()))
                : Optional.empty();
    }

    /**
     * @param title the badge's name, as the card writes it: "Phénomène"
     * @param tier  BRONZE to LEGEND, or MYTHIC for a feat; null for a badge with a single level
     * @param code  the badge, and its family: the card draws its crest from them (#317)
     */
    record BadgeTitle(String title, String tier, String code, String family) {
    }
}
