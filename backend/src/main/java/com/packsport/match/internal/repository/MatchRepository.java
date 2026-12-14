package com.packsport.match.internal.repository;

import com.packsport.match.internal.model.Match;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.UUID;

public interface MatchRepository extends JpaRepository<Match, UUID> {

    List<Match> findByScoreEnteredAtIsNotNullOrderByPlayedAt();

    /**
     * Matches with a score the player attended, validated after {@code since} by their creator,
     * or not validated by hand and created after {@code createdAfter} (they validate themselves
     * {@code VALIDATION_DELAY} after their creation), latest played first. Like an Eloquent
     * {@code whereHas('players', ...)} on the match_player table. The caller keeps those whose
     * validation is past.
     */
    @Query("""
            select distinct m from Match m join m.players p
            where p.playerId = :playerId and m.scoreEnteredAt is not null
              and (m.validatedAt > :since or (m.validatedAt is null and m.createdAt > :createdAfter))
            order by m.playedAt desc
            """)
    List<Match> findAttendedValidatedWithScoreAfter(UUID playerId, Instant since, Instant createdAfter);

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

    /** #270: the matches whose opponent team, one of these, has not answered yet; latest played first. */
    List<Match> findBySideBTeamIdInAndOpponentPendingSinceIsNotNullOrderByPlayedAtDesc(Collection<UUID> teamIds);

    /** #270: the opponent requests sent before this time and still unanswered: they expired. */
    List<Match> findByOpponentPendingSinceBefore(Instant sentBefore);

    /** The demo request of #270 was already seeded. */
    boolean existsBySideANameAndCreatedBy(String sideAName, UUID createdBy);
}
