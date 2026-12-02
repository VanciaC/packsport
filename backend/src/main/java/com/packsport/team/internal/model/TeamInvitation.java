package com.packsport.team.internal.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.IdClass;
import jakarta.persistence.Table;

import java.io.Serializable;
import java.time.Instant;
import java.util.Objects;
import java.util.UUID;

/**
 * A captain invited a friend into their team (#86), who has not answered yet. Accepting makes
 * them a member and deletes the invitation; so does declining, without joining.
 */
@Entity
@Table(name = "team_invitation")
@IdClass(TeamInvitation.Key.class)
public class TeamInvitation {

    @Id
    @Column(name = "team_id", nullable = false, updatable = false)
    private UUID teamId;

    @Id
    @Column(name = "player_id", nullable = false, updatable = false)
    private UUID playerId;

    @Column(name = "invited_by", nullable = false, updatable = false)
    private UUID invitedBy;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    /** Required by JPA. Not meant to be called by application code. */
    protected TeamInvitation() {
    }

    public TeamInvitation(UUID teamId, UUID playerId, UUID invitedBy, Instant now) {
        this.teamId = Objects.requireNonNull(teamId, "teamId");
        this.playerId = Objects.requireNonNull(playerId, "playerId");
        this.invitedBy = Objects.requireNonNull(invitedBy, "invitedBy");
        this.createdAt = Objects.requireNonNull(now, "now");
    }

    public UUID getTeamId() {
        return teamId;
    }

    public UUID getPlayerId() {
        return playerId;
    }

    public UUID getInvitedBy() {
        return invitedBy;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    /** The composite key: one pending invitation per team and player. */
    public static class Key implements Serializable {
        private UUID teamId;
        private UUID playerId;

        protected Key() {
        }

        public Key(UUID teamId, UUID playerId) {
            this.teamId = teamId;
            this.playerId = playerId;
        }

        @Override
        public boolean equals(Object other) {
            return other instanceof Key key && Objects.equals(teamId, key.teamId)
                    && Objects.equals(playerId, key.playerId);
        }

        @Override
        public int hashCode() {
            return Objects.hash(teamId, playerId);
        }
    }
}
