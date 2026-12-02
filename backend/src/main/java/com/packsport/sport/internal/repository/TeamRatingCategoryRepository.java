package com.packsport.sport.internal.repository;

import com.packsport.sport.internal.model.Sport;
import com.packsport.sport.internal.model.TeamRatingCategory;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface TeamRatingCategoryRepository extends JpaRepository<TeamRatingCategory, UUID> {

    List<TeamRatingCategory> findBySportAndActiveTrueOrderByDisplayOrder(Sport sport);
}
