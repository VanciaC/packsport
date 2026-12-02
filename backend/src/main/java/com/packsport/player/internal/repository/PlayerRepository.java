package com.packsport.player.internal.repository;

import com.packsport.player.internal.model.Player;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

public interface PlayerRepository extends JpaRepository<Player, UUID> {

    /** Returns the ids that match a player, without loading the entities. */
    @Query("select p.id from Player p where p.id in :ids")
    Set<UUID> findExistingIds(Collection<UUID> ids);

    /** Returns the ids of all players, oldest first, without loading the entities. */
    @Query("select p.id from Player p order by p.createdAt, p.id")
    List<UUID> findAllIdsOldestFirst();

    /** True if a player already has this handle, ignoring case: same rule as the unique index. */
    @Query("""
            select count(p) > 0 from Player p
            where lower(coalesce(p.nickname, p.fullName)) = lower(:displayName) and p.tag = :tag
            """)
    boolean existsByHandle(String displayName, String tag);

    /**
     * The player with an account whose handle is exactly {@code displayName}#{@code tag}, ignoring
     * the case of the name: same rule as the unique index. Guests have no tag, so they are never found.
     */
    @Query("""
            select p from Player p
            where p.guest = false
              and lower(coalesce(p.nickname, p.fullName)) = lower(:displayName)
              and p.tag = :tag
            """)
    Optional<Player> findByHandle(String displayName, String tag);

    /** Same, among the other players: a player keeping their own handle does not take it from themselves. */
    @Query("""
            select count(p) > 0 from Player p
            where lower(coalesce(p.nickname, p.fullName)) = lower(:displayName) and p.tag = :tag
              and p.id <> :playerId
            """)
    boolean existsByHandleForAnother(String displayName, String tag, UUID playerId);
}
