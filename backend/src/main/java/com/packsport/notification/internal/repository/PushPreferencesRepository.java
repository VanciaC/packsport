package com.packsport.notification.internal.repository;

import com.packsport.notification.internal.model.PushPreferences;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.UUID;

public interface PushPreferencesRepository extends JpaRepository<PushPreferences, UUID> {
}
