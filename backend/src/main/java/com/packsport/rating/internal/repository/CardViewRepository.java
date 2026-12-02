package com.packsport.rating.internal.repository;

import com.packsport.rating.internal.model.CardView;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CardViewRepository extends JpaRepository<CardView, CardView.Key> {
}
