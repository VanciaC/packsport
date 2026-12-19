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

    /** #373: null when nobody remembers it ("Je sais plus"); it then counts as zero. */
    @Column
    private Integer value;

    @Column(name = "declared_at", nullable = false)
    private Instant declaredAt;

    /** Required by JPA. Not meant to be called by application code. */
    protected StatDeclaration() {
    }

    StatDeclaration(UUID playerId, String statCode, Integer value, Instant declaredAt) {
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

    /** The value, or null when unknown ("Je sais plus", #373). */
    public Integer getValue() {
        return value;
    }

    public Instant getDeclaredAt() {
        return declaredAt;
    }

    /** #373: the value as it counts, zero when unknown. */
    public int countedValue() {
        return value == null ? 0 : value;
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
