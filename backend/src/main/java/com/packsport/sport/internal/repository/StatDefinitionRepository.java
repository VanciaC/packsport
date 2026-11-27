package com.packsport.sport.internal.repository;

import com.packsport.sport.internal.model.Sport;
import com.packsport.sport.internal.model.StatDefinition;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface StatDefinitionRepository extends JpaRepository<StatDefinition, UUID> {

    List<StatDefinition> findBySportAndActiveTrueOrderByDisplayOrder(Sport sport);
}
