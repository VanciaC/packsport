package com.packsport.rating.internal.repository;

import com.packsport.rating.internal.model.PlayerRating;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface PlayerRatingRepository extends JpaRepository<PlayerRating, UUID> {

    Optional<PlayerRating> findByMatchIdAndRaterIdAndRatedId(UUID matchId, UUID raterId, UUID ratedId);

    List<PlayerRating> findByMatchIdAndRaterIdOrderByUpdatedAt(UUID matchId, UUID raterId);

    /** Every rating given in one match: who has finished (#244). */
    List<PlayerRating> findByMatchId(UUID matchId);

    /** How many players a player rated in one match: unlocks their own ratings (RG-04). */
    long countByMatchIdAndRaterId(UUID matchId, UUID raterId);

    /** Every rating a player received in one sport, all matches together: the input of the card. */
    List<PlayerRating> findByRatedIdAndSportCode(UUID ratedId, String sportCode);

    /** The same for several players at once (#331), with their scores: one query, not one per rating. */
    @Query("select distinct r from PlayerRating r left join fetch r.scores "
            + "where r.ratedId in :ratedIds and r.sportCode = :sportCode")
    List<PlayerRating> findReceived(Collection<UUID> ratedIds, String sportCode);

    /** How many players each rater rated in each of these matches (RG-04, #331). */
    @Query("""
            select new com.packsport.rating.internal.repository.PlayerRatingRepository$RatedCount(
                r.matchId, r.raterId, count(r))
            from PlayerRating r
            where r.matchId in :matchIds
            group by r.matchId, r.raterId
            """)
    List<RatedCount> countRated(Collection<UUID> matchIds);

    record RatedCount(UUID matchId, UUID raterId, long rated) {
    }

    /** US-06: every rating the player gave, for their export. */
    List<PlayerRating> findByRaterIdOrderByCreatedAt(UUID raterId);
}
