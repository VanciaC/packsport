package com.packsport.player.internal.repository;

import com.packsport.player.internal.model.Player;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.Collection;
import java.util.List;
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
     * Players with an account whose nickname or real name contains {@code pattern} (already
     * lower case, with its % wildcards), by display name. Guests are left out: they belong
     * to one match.
     */
    @Query("""
            select p from Player p
            where p.guest = false
              and (lower(p.nickname) like :pattern or lower(p.fullName) like :pattern)
            order by lower(coalesce(p.nickname, p.fullName)), p.tag
            """)
    List<Player> searchByName(String pattern, Pageable page);

    /** Players with an account named {@code displayName} whose tag starts with {@code tagPrefix}: "Zizou#K7". */
    @Query("""
            select p from Player p
            where p.guest = false
              and lower(coalesce(p.nickname, p.fullName)) = lower(:displayName)
              and p.tag like :tagPrefix
            order by p.tag
            """)
    List<Player> searchByHandle(String displayName, String tagPrefix, Pageable page);

    /** Same, among the other players: a player keeping their own handle does not take it from themselves. */
    @Query("""
            select count(p) > 0 from Player p
            where lower(coalesce(p.nickname, p.fullName)) = lower(:displayName) and p.tag = :tag
              and p.id <> :playerId
            """)
    boolean existsByHandleForAnother(String displayName, String tag, UUID playerId);
}
