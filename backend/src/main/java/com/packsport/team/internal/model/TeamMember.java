package com.packsport.team.internal.model;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;

import java.time.Instant;
import java.util.Objects;
import java.util.UUID;

/** A player in a team, with their role. Part of {@link Team}. */
@Embeddable
public class TeamMember {

    @Column(name = "player_id", nullable = false)
    private UUID playerId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private TeamRole role;

    @Column(name = "joined_at", nullable = false)
    private Instant joinedAt;

    /** Required by JPA. Not meant to be called by application code. */
    protected TeamMember() {
    }

    TeamMember(UUID playerId, TeamRole role, Instant joinedAt) {
        this.playerId = playerId;
        this.role = role;
        this.joinedAt = joinedAt;
    }

    public UUID getPlayerId() {
        return playerId;
    }

    public TeamRole getRole() {
        return role;
    }

    public Instant getJoinedAt() {
        return joinedAt;
    }

    /** Same identity as the table's primary key: a player appears once per team. */
    @Override
    public boolean equals(Object other) {
        return other instanceof TeamMember that && Objects.equals(playerId, that.playerId);
    }

    @Override
    public int hashCode() {
        return Objects.hashCode(playerId);
    }
}
