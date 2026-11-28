package com.packsport.player;

import com.packsport.player.internal.repository.PlayerRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Collection;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;

/**
 * Public entry point of the player module for other modules,
 * which only refer to players by id.
 */
@Service
@Transactional(readOnly = true)
public class PlayerDirectory {

    private final PlayerRepository players;

    public PlayerDirectory(PlayerRepository players) {
        this.players = players;
    }

    /** Returns the given ids that match no player, in the order they were given. */
    public Set<UUID> findMissing(Collection<UUID> ids) {
        if (ids.isEmpty()) {
            return Set.of();
        }
        Set<UUID> missing = new LinkedHashSet<>(ids);
        missing.removeAll(players.findExistingIds(ids));
        return missing;
    }

    /** Returns the ids of all players, oldest first. */
    public List<UUID> findAllIds() {
        return players.findAllIdsOldestFirst();
    }
}
