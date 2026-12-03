package com.packsport.rating.internal.repository;

import com.packsport.rating.internal.model.RatingSkip;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface RatingSkipRepository extends JpaRepository<RatingSkip, RatingSkip.Key> {

    List<RatingSkip> findByMatchIdAndRaterId(UUID matchId, UUID raterId);

    List<RatingSkip> findByMatchId(UUID matchId);
}
