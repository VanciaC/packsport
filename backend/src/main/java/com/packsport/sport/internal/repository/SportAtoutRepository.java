package com.packsport.sport.internal.repository;

import com.packsport.sport.internal.model.Sport;
import com.packsport.sport.internal.model.SportAtout;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface SportAtoutRepository extends JpaRepository<SportAtout, UUID> {

    List<SportAtout> findBySportAndActiveTrueOrderByDisplayOrder(Sport sport);
}
