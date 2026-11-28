package com.packsport.match.internal.service;

import java.util.Set;
import java.util.UUID;

/** Thrown when a match refers to player ids that match no player. */
public class UnknownPlayersException extends RuntimeException {

    private final Set<UUID> playerIds;

    public UnknownPlayersException(Set<UUID> playerIds) {
        super("Unknown players: " + playerIds);
        this.playerIds = Set.copyOf(playerIds);
    }

    public Set<UUID> getPlayerIds() {
        return playerIds;
    }
}
