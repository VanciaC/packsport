package com.packsport.match.internal.model;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;

import java.time.Instant;
import java.util.Objects;
import java.util.UUID;

/**
 * #373: the manager of a side entered other stats than the ones a player declared ("Corriger").
 * The player is told until they have seen it. Part of {@link Match}.
 */
@Embeddable
public class StatCorrection {

    @Column(name = "player_id", nullable = false)
    private UUID playerId;

    @Column(name = "corrected_by", nullable = false)
    private UUID correctedBy;

    @Column(name = "corrected_at", nullable = false)
    private Instant correctedAt;

    /** Required by JPA. Not meant to be called by application code. */
    protected StatCorrection() {
    }

    StatCorrection(UUID playerId, UUID correctedBy, Instant correctedAt) {
        this.playerId = playerId;
        this.correctedBy = correctedBy;
        this.correctedAt = correctedAt;
    }

    public UUID getPlayerId() {
        return playerId;
    }

    public UUID getCorrectedBy() {
        return correctedBy;
    }

    public Instant getCorrectedAt() {
        return correctedAt;
    }

    /** Same identity as the table's primary key: one correction to see per player. */
    @Override
    public boolean equals(Object other) {
        return other instanceof StatCorrection that && Objects.equals(playerId, that.playerId);
    }

    @Override
    public int hashCode() {
        return Objects.hashCode(playerId);
    }
}
