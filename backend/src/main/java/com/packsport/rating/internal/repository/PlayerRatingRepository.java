package com.packsport.rating.internal.repository;

import com.packsport.rating.internal.model.PlayerRating;
import org.springframework.data.jpa.repository.JpaRepository;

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

    /** US-06: every rating the player gave, for their export. */
    List<PlayerRating> findByRaterIdOrderByCreatedAt(UUID raterId);
}
