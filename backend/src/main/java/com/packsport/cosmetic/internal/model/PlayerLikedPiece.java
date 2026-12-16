package com.packsport.cosmetic.internal.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.time.Instant;
import java.util.UUID;

/** A piece of the catalogue the player likes (US-67, #320), unlocked or not. */
@Entity
@Table(name = "player_liked_piece")
public class PlayerLikedPiece {

    @Id
    private UUID id;

    @Column(name = "player_id", nullable = false)
    private UUID playerId;

    @Column(name = "sport_code", nullable = false)
    private String sportCode;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private RewardKind kind;

    @Column(nullable = false)
    private String code;

    @Column(name = "liked_at", nullable = false)
    private Instant likedAt;

    /** Required by JPA. Not meant to be called by application code. */
    protected PlayerLikedPiece() {
    }

    public PlayerLikedPiece(UUID playerId, String sportCode, RewardKind kind, String code, Instant likedAt) {
        this.id = UUID.randomUUID();
        this.playerId = playerId;
        this.sportCode = sportCode;
        this.kind = kind;
        this.code = code;
        this.likedAt = likedAt;
    }

    public String getSportCode() {
        return sportCode;
    }

    public RewardKind getKind() {
        return kind;
    }

    public String getCode() {
        return code;
    }

    public Instant getLikedAt() {
        return likedAt;
    }
}
