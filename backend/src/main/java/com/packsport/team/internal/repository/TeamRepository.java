package com.packsport.team.internal.repository;

import com.packsport.team.internal.model.Team;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface TeamRepository extends JpaRepository<Team, UUID> {

    /** The teams a player belongs to, captain or member, by name. */
    @Query("select t from Team t join t.members m where m.playerId = :playerId order by lower(t.name)")
    List<Team> findByMember(@Param("playerId") UUID playerId);

    /** The team with this handle (US-53): the name without regard to case, and the tag. */
    @Query("select t from Team t where lower(t.name) = lower(:name) and t.tag = :tag")
    Optional<Team> findByHandle(@Param("name") String name, @Param("tag") String tag);

    default boolean existsByHandle(String name, String tag) {
        return findByHandle(name, tag).isPresent();
    }
}
