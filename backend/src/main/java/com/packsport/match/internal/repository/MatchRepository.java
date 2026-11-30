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
}
