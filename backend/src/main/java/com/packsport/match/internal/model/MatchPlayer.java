package com.packsport.match.internal.model;

import com.packsport.sport.Side;
import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;

import java.util.Objects;
import java.util.UUID;

/** A player present at a match, and the side they played on. Part of {@link Match}. */
@Embeddable
public class MatchPlayer {

    @Column(name = "player_id", nullable = false)
    private UUID playerId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Side side;

    /** Required by JPA. Not meant to be called by application code. */
    protected MatchPlayer() {
    }

    MatchPlayer(UUID playerId, Side side) {
        this.playerId = playerId;
        this.side = side;
    }

    public UUID getPlayerId() {
        return playerId;
    }

    public Side getSide() {
        return side;
    }

    /** Same identity as the table's primary key: a player appears once per match. */
    @Override
    public boolean equals(Object other) {
        return other instanceof MatchPlayer that && Objects.equals(playerId, that.playerId);
    }

    @Override
    public int hashCode() {
        return Objects.hashCode(playerId);
    }
}
