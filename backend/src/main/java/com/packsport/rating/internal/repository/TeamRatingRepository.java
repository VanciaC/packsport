package com.packsport.rating.internal.repository;

import com.packsport.rating.internal.model.TeamRating;
import com.packsport.sport.Side;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface TeamRatingRepository extends JpaRepository<TeamRating, UUID> {

    Optional<TeamRating> findByMatchIdAndRaterIdAndSide(UUID matchId, UUID raterId, Side side);

    List<TeamRating> findByMatchId(UUID matchId);

    List<TeamRating> findByMatchIdIn(Collection<UUID> matchIds);
}
