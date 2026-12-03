package com.packsport.rating.internal.repository;

import com.packsport.rating.internal.model.RatingClosure;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.UUID;

public interface RatingClosureRepository extends JpaRepository<RatingClosure, UUID> {
}
