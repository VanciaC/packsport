package com.packsport.sport.internal.repository;

import com.packsport.sport.internal.model.Sport;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface SportRepository extends JpaRepository<Sport, UUID> {

    Optional<Sport> findByCodeAndActiveTrue(String code);

    List<Sport> findByActiveTrueOrderByName();
}
