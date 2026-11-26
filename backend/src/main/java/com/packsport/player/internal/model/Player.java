package com.packsport.player.internal.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "player")
public class Player {

    public static final int DISPLAY_NAME_MAX_LENGTH = 50;

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "display_name", nullable = false, length = DISPLAY_NAME_MAX_LENGTH)
    private String displayName;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    /** Required by JPA. Not meant to be called by application code. */
    protected Player() {
    }

    public Player(String displayName) {
        this.displayName = normalizeDisplayName(displayName);
        this.createdAt = Instant.now();
    }

    public void rename(String newDisplayName) {
        this.displayName = normalizeDisplayName(newDisplayName);
    }

    public UUID getId() {
        return id;
    }

    public String getDisplayName() {
        return displayName;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    private static String normalizeDisplayName(String displayName) {
        if (displayName == null || displayName.isBlank()) {
            throw new IllegalArgumentException("Display name must not be blank");
        }
        String trimmed = displayName.strip();
        if (trimmed.length() > DISPLAY_NAME_MAX_LENGTH) {
            throw new IllegalArgumentException(
                    "Display name must be at most " + DISPLAY_NAME_MAX_LENGTH + " characters");
        }
        return trimmed;
    }
}
