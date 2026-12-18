package com.packsport.match.internal.model;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;

import java.time.Instant;
import java.util.Objects;
import java.util.UUID;

/**
 * #350: one stat a player declared for themselves, e.g. 2 goals, waiting for the manager of their
 * side to accept or correct it. It counts only once accepted. Part of {@link Match}.
 */
@Embeddable
public class StatDeclaration {

    @Column(name = "player_id", nullable = false)
    private UUID playerId;

    @Column(name = "stat_code", nullable = false)
    private String statCode;

    @Column(nullable = false)
    private int value;

    @Column(name = "declared_at", nullable = false)
    private Instant declaredAt;

    /** Required by JPA. Not meant to be called by application code. */
    protected StatDeclaration() {
    }

    StatDeclaration(UUID playerId, String statCode, int value, Instant declaredAt) {
        this.playerId = playerId;
        this.statCode = statCode;
        this.value = value;
        this.declaredAt = declaredAt;
    }

    public UUID getPlayerId() {
        return playerId;
    }

    public String getStatCode() {
        return statCode;
    }

    public int getValue() {
        return value;
    }

    public Instant getDeclaredAt() {
        return declaredAt;
    }

    /** Same identity as the table's primary key: one value per player and stat. */
    @Override
    public boolean equals(Object other) {
        return other instanceof StatDeclaration that
                && Objects.equals(playerId, that.playerId)
                && Objects.equals(statCode, that.statCode);
    }

    @Override
    public int hashCode() {
        return Objects.hash(playerId, statCode);
    }
}
