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

    /** True for a player added by a match creator, without an account (US-12). */
    @Column(nullable = false)
    private boolean guest;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    /** Required by JPA. Not meant to be called by application code. */
    protected Player() {
    }

    public Player(String displayName) {
        this(displayName, false);
    }

    private Player(String displayName, boolean guest) {
        this.displayName = normalizeDisplayName(displayName);
        this.guest = guest;
        this.createdAt = Instant.now();
    }

    /**
     * A player without an account, added while entering a match. Matches and ratings
     * refer to them by id like any player, so claiming the profile later (US-52)
     * only attaches an account to this row.
     */
    public static Player guest(String displayName) {
        return new Player(displayName, true);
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

    public boolean isGuest() {
        return guest;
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
