package com.packsport.friend.internal.repository;

import com.packsport.friend.internal.model.Friendship;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface FriendshipRepository extends JpaRepository<Friendship, UUID> {

    /** The link between two players, whichever asked. */
    @Query("""
            select f from Friendship f
            where (f.requesterId = :a and f.addresseeId = :b) or (f.requesterId = :b and f.addresseeId = :a)
            """)
    Optional<Friendship> findPair(@Param("a") UUID a, @Param("b") UUID b);

    /** Every link of a player, accepted or pending, asked or received. */
    @Query("select f from Friendship f where f.requesterId = :playerId or f.addresseeId = :playerId")
    List<Friendship> findAllOf(@Param("playerId") UUID playerId);
}
