package com.packsport.player.internal.repository;

import com.packsport.player.internal.model.Player;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.Collection;
import java.util.Set;
import java.util.UUID;

public interface PlayerRepository extends JpaRepository<Player, UUID> {

    /** Returns the ids that match a player, without loading the entities. */
    @Query("select p.id from Player p where p.id in :ids")
    Set<UUID> findExistingIds(Collection<UUID> ids);
}
