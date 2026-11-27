package com.packsport.sport.internal.repository;

import com.packsport.sport.internal.model.RatingCategory;
import com.packsport.sport.internal.model.Sport;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface RatingCategoryRepository extends JpaRepository<RatingCategory, UUID> {

    List<RatingCategory> findBySportAndActiveTrueOrderByDisplayOrder(Sport sport);
}
