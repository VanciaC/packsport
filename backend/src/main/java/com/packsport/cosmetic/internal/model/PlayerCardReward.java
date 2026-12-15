package com.packsport.cosmetic.internal.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.time.Instant;
import java.util.UUID;

/** A card reward a player unlocked: since when, and whether they saw it ("Du nouveau !"). */
@Entity
@Table(name = "player_card_reward")
public class PlayerCardReward {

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

    @Column(name = "unlocked_at", nullable = false)
    private Instant unlockedAt;

    @Column(name = "seen_at")
    private Instant seenAt;

    /** Required by JPA. Not meant to be called by application code. */
    protected PlayerCardReward() {
    }

    public PlayerCardReward(UUID playerId, String sportCode, CardReward reward, Instant unlockedAt) {
        this.id = UUID.randomUUID();
        this.playerId = playerId;
        this.sportCode = sportCode;
        this.kind = reward.kind();
        this.code = reward.code();
        this.unlockedAt = unlockedAt;
    }

    public void markSeen(Instant now) {
        if (seenAt == null) {
            seenAt = now;
        }
    }

    public boolean isNew() {
        return seenAt == null;
    }

    public boolean is(CardReward reward) {
        return kind == reward.kind() && code.equals(reward.code());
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

    public Instant getUnlockedAt() {
        return unlockedAt;
    }
}
