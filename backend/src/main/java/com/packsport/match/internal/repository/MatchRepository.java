package com.packsport.match.internal.repository;

import com.packsport.match.internal.model.Match;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public interface MatchRepository extends JpaRepository<Match, UUID> {

    List<Match> findByScoreEnteredAtIsNotNullOrderByPlayedAt();

    /**
     * Matches the player attended whose score was entered after {@code since}, latest played
     * first. Like an Eloquent {@code whereHas('players', ...)} on the match_player table.
     */
    @Query("""
            select distinct m from Match m join m.players p
            where p.playerId = :playerId and m.scoreEnteredAt > :since
            order by m.playedAt desc
            """)
    List<Match> findAttendedWithScoreEnteredAfter(UUID playerId, Instant since);

    /**
     * The matches a player played in or created ("Mes matchs", US-13), latest played first;
     * equal dates by creation, newest first, so the order never changes between two requests.
     */
    @Query("""
            select distinct m from Match m left join m.players p
            where p.playerId = :playerId or m.createdBy = :playerId
            order by m.playedAt desc, m.createdAt desc
            """)
    List<Match> findPlayedOrCreatedBy(UUID playerId);

    /** The matches of a sport the player played in, latest played first (US-33). */
    @Query("""
            select distinct m from Match m join m.players p
            where p.playerId = :playerId and m.sportCode = :sportCode
            order by m.playedAt desc
            """)
    List<Match> findPlayedInSport(UUID playerId, String sportCode);

    /** The matches a team played a side of (US-53), from either side. */
    List<Match> findBySideATeamIdOrSideBTeamId(UUID sideATeamId, UUID sideBTeamId);
}
