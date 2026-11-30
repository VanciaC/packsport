package com.packsport.rating.internal.repository;

import com.packsport.rating.internal.model.SelfAssessment;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface SelfAssessmentRepository extends JpaRepository<SelfAssessment, UUID> {

    /** History of a player in a sport, newest first: the first one is the current view (RG-15). */
    List<SelfAssessment> findByPlayerIdAndSportCodeOrderByCreatedAtDesc(UUID playerId, String sportCode);
}
