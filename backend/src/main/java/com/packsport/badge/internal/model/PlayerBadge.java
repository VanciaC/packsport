package com.packsport.badge.internal.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.time.Instant;
import java.util.UUID;

/**
 * A badge a player unlocked (US-35): which level of it, since when, and whether they saw it.
 * The catalogue itself is code ({@code BadgeRule}); this row is what the player keeps of it.
 */
@Entity
@Table(name = "player_badge")
public class PlayerBadge {

    @Id
    private UUID id;

    @Column(name = "player_id", nullable = false)
    private UUID playerId;

    @Column(name = "sport_code", nullable = false)
    private String sportCode;

    @Column(nullable = false)
    private String code;

    @Column(nullable = false)
    private int level;

    @Column(name = "unlocked_at", nullable = false)
    private Instant unlockedAt;

    @Column(name = "seen_at")
    private Instant seenAt;

    /** Required by JPA. Not meant to be called by application code. */
    protected PlayerBadge() {
    }

    public PlayerBadge(UUID playerId, String sportCode, String code, int level, Instant unlockedAt) {
        if (level < 1) {
            throw new IllegalArgumentException("A badge is unlocked from level 1, got " + level);
        }
        this.id = UUID.randomUUID();
        this.playerId = playerId;
        this.sportCode = sportCode;
        this.code = code;
        this.level = level;
        this.unlockedAt = unlockedAt;
    }

    /**
     * The player reached another level. A higher one is news again ("Nouveau badge !"); a lower
     * one (a match deleted, a rating changed) is not.
     */
    public void reach(int newLevel, Instant now) {
        if (newLevel < 1) {
            throw new IllegalArgumentException("A badge is unlocked from level 1, got " + newLevel);
        }
        if (newLevel > level) {
            unlockedAt = now;
            seenAt = null;
        }
        level = newLevel;
    }

    public void markSeen(Instant now) {
        if (seenAt == null) {
            seenAt = now;
        }
    }

    public boolean isNew() {
        return seenAt == null;
    }

    public UUID getId() {
        return id;
    }

    public UUID getPlayerId() {
        return playerId;
    }

    public String getSportCode() {
        return sportCode;
    }

    public String getCode() {
        return code;
    }

    public int getLevel() {
        return level;
    }

    public Instant getUnlockedAt() {
        return unlockedAt;
    }

    public Instant getSeenAt() {
        return seenAt;
    }
}
