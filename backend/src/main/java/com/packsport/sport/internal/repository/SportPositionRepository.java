package com.packsport.sport.internal.repository;

import com.packsport.sport.internal.model.Sport;
import com.packsport.sport.internal.model.SportPosition;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface SportPositionRepository extends JpaRepository<SportPosition, UUID> {

    List<SportPosition> findBySportAndActiveTrueOrderByDisplayOrder(Sport sport);
}
