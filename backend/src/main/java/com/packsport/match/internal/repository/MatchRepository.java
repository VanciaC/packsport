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
     * Matches with a score one of the players attended, validated after {@code since} by their creator,
     * or not validated by hand and created after {@code createdAfter} (they validate themselves
     * {@code VALIDATION_DELAY} after their creation, or later when a contested score was agreed on,
     * #297), latest played first. Like an Eloquent
     * {@code whereHas('players', ...)} on the match_player table. The caller keeps those whose
     * validation is past.
     */
    @Query("""
            select distinct m from Match m join m.players p
            where p.playerId in :playerIds and m.scoreEnteredAt is not null
              and (m.validatedAt > :since or (m.validatedAt is null
                and (m.createdAt > :createdAfter or m.scoreAgreedAt > :createdAfter)))
            order by m.playedAt desc
            """)
    List<Match> findAttendedValidatedWithScoreAfter(Collection<UUID> playerIds, Instant since, Instant createdAfter);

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

    /**
     * #297: the contested scores this player must answer: as the creator for side A, as a captain
     * or manager of one of these teams for side B; the first to end first.
     */
    @Query("""
            select m from Match m
            where m.scoreContestedAt is not null
              and ((m.scoreAnswerSide = com.packsport.sport.Side.A and m.createdBy = :playerId)
                or (m.scoreAnswerSide = com.packsport.sport.Side.B and m.sideBTeamId in :teamIds))
            order by m.scoreContestedAt
            """)
    List<Match> findContestsToAnswer(UUID playerId, Collection<UUID> teamIds);

    /**
     * #297: the matches these teams confirmed as the opponent, with a score, created after this
     * time, whose score is contested or was agreed on after it, or waits for their answer (#349).
     */
    @Query("""
            select m from Match m
            where m.sideBTeamId in :teamIds and m.opponentPendingSince is null
              and m.validatedAt is null and m.scoreEnteredAt is not null
              and (m.createdAt > :after or m.scoreContestedAt is not null or m.scoreAgreedAt > :after
                or m.scoreAnswerSince is not null)
            """)
    List<Match> findScoredAgainst(Collection<UUID> teamIds, Instant after);

    /** #297: the scores contested before this time and still not agreed on: their time is over. */
    List<Match> findByScoreContestedAtLessThanEqual(Instant contestedBefore);

    /** The demo request of #270 was already seeded. */
    boolean existsBySideANameAndCreatedBy(String sideAName, UUID createdBy);
}
