package com.packsport.team.internal.repository;

import com.packsport.team.internal.model.Team;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.UUID;

public interface TeamRepository extends JpaRepository<Team, UUID> {

    /** The teams a player belongs to, captain or member, by name. */
    @Query("select t from Team t join t.members m where m.playerId = :playerId order by lower(t.name)")
    List<Team> findByMember(@Param("playerId") UUID playerId);
}
