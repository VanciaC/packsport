package com.packsport.player;

import com.packsport.player.internal.model.Player;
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

    /**
     * Registers a guest: a player without an account, added by a match creator (US-12).
     * Joins the caller's transaction, so the guest disappears if the match is rejected.
     *
     * @return the new player's id
     * @throws IllegalArgumentException if the name is blank or too long
     */
    @Transactional
    public UUID registerGuest(String displayName) {
        return players.save(Player.guest(displayName)).getId();
    }

    /** True if this id is a guest, a player without an account. False for unknown ids. */
    public boolean isGuest(UUID id) {
        return players.findById(id).map(Player::isGuest).orElse(false);
    }

    /** Returns the ids of all players, oldest first. */
    public List<UUID> findAllIds() {
        return players.findAllIdsOldestFirst();
    }
}
