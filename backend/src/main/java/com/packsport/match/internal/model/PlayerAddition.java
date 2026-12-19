package com.packsport.match.internal.model;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;

import java.time.Instant;
import java.util.Objects;
import java.util.UUID;

/**
 * Someone else put the player in the match: a friend who recorded it, the manager of a team
 * saying who played, an accepted challenge. The player is told ("Inscrit à un match") until they
 * open the match. Part of {@link Match}.
 */
@Embeddable
public class PlayerAddition {

    @Column(name = "player_id", nullable = false)
    private UUID playerId;

    @Column(name = "added_by", nullable = false)
    private UUID addedBy;

    @Column(name = "added_at", nullable = false)
    private Instant addedAt;

    /** Required by JPA. Not meant to be called by application code. */
    protected PlayerAddition() {
    }

    PlayerAddition(UUID playerId, UUID addedBy, Instant addedAt) {
        this.playerId = playerId;
        this.addedBy = addedBy;
        this.addedAt = addedAt;
    }

    public UUID getPlayerId() {
        return playerId;
    }

    public UUID getAddedBy() {
        return addedBy;
    }

    public Instant getAddedAt() {
        return addedAt;
    }

    /** Same identity as the table's primary key: one addition to see per player. */
    @Override
    public boolean equals(Object other) {
        return other instanceof PlayerAddition that && Objects.equals(playerId, that.playerId);
    }

    @Override
    public int hashCode() {
        return Objects.hashCode(playerId);
    }
}
