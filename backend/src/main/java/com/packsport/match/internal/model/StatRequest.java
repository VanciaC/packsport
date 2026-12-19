package com.packsport.match.internal.model;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;

import java.time.Instant;
import java.util.Objects;
import java.util.UUID;

/**
 * #373: the manager of a side asked one of its players for their goals and assists ("Lui
 * demander"). It waits until the player declares them, or the manager fills them in. Part of
 * {@link Match}.
 */
@Embeddable
public class StatRequest {

    @Column(name = "player_id", nullable = false)
    private UUID playerId;

    @Column(name = "asked_by", nullable = false)
    private UUID askedBy;

    @Column(name = "asked_at", nullable = false)
    private Instant askedAt;

    /** Required by JPA. Not meant to be called by application code. */
    protected StatRequest() {
    }

    StatRequest(UUID playerId, UUID askedBy, Instant askedAt) {
        this.playerId = playerId;
        this.askedBy = askedBy;
        this.askedAt = askedAt;
    }

    public UUID getPlayerId() {
        return playerId;
    }

    public UUID getAskedBy() {
        return askedBy;
    }

    public Instant getAskedAt() {
        return askedAt;
    }

    /** Same identity as the table's primary key: one request per player. */
    @Override
    public boolean equals(Object other) {
        return other instanceof StatRequest that && Objects.equals(playerId, that.playerId);
    }

    @Override
    public int hashCode() {
        return Objects.hashCode(playerId);
    }
}
