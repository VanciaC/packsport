package com.packsport.team.internal.repository;

import com.packsport.team.internal.model.TeamChallenge;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.UUID;

public interface TeamChallengeRepository extends JpaRepository<TeamChallenge, UUID> {

    /** Challenges sent to these teams, still pending and before kickoff, soonest first. */
    @Query("""
            select c from TeamChallenge c
            where c.challengedTeamId in :teamIds and c.status = :pending and c.playedAt > :now
            order by c.playedAt, c.createdAt""")
    List<TeamChallenge> findByStatusTo(@Param("teamIds") Collection<UUID> teamIds,
            @Param("pending") TeamChallenge.Status pending, @Param("now") Instant now);

    default List<TeamChallenge> findOpenTo(Collection<UUID> teamIds, Instant now) {
        return findByStatusTo(teamIds, TeamChallenge.Status.PENDING, now);
    }

    /** Challenges these teams sent whose kickoff is after {@code since}, latest sent first. */
    @Query("""
            select c from TeamChallenge c
            where c.challengerTeamId in :teamIds and c.playedAt > :since
            order by c.createdAt desc""")
    List<TeamChallenge> findSentBy(@Param("teamIds") Collection<UUID> teamIds, @Param("since") Instant since);
}
