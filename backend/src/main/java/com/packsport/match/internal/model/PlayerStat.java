package com.packsport.match.internal.model;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;

import java.time.Instant;
import java.util.Objects;
import java.util.UUID;

/** One stat of one player in a match, e.g. 2 goals. Part of {@link Match}. */
@Embeddable
public class PlayerStat {

    @Column(name = "player_id", nullable = false)
    private UUID playerId;

    @Column(name = "stat_code", nullable = false)
    private String statCode;

    @Column(nullable = false)
    private int value;

    @Column(name = "entered_by", nullable = false)
    private UUID enteredBy;

    @Column(name = "entered_at", nullable = false)
    private Instant enteredAt;

    /** Required by JPA. Not meant to be called by application code. */
    protected PlayerStat() {
    }

    PlayerStat(UUID playerId, String statCode, int value, UUID enteredBy, Instant enteredAt) {
        this.playerId = playerId;
        this.statCode = statCode;
        this.value = value;
        this.enteredBy = enteredBy;
        this.enteredAt = enteredAt;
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

    public UUID getEnteredBy() {
        return enteredBy;
    }

    public Instant getEnteredAt() {
        return enteredAt;
    }

    /** Same identity as the table's primary key: one value per player and stat. */
    @Override
    public boolean equals(Object other) {
        return other instanceof PlayerStat that
                && Objects.equals(playerId, that.playerId)
                && Objects.equals(statCode, that.statCode);
    }

    @Override
    public int hashCode() {
        return Objects.hash(playerId, statCode);
    }
}
