package com.packsport.team.internal.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.time.Instant;
import java.util.Objects;
import java.util.UUID;

/**
 * A team's invitation link (US-08): whoever opens it can join the team as a member, as many
 * people as the captain shares it with. One per team; a new one replaces the token, so the old
 * link stops working, and turning it off deletes it.
 */
@Entity
@Table(name = "team_invite_link")
public class TeamInviteLink {

    @Id
    @Column(name = "team_id", nullable = false, updatable = false)
    private UUID teamId;

    @Column(name = "token", nullable = false)
    private String token;

    @Column(name = "created_by", nullable = false)
    private UUID createdBy;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    /** Required by JPA. Not meant to be called by application code. */
    protected TeamInviteLink() {
    }

    public TeamInviteLink(UUID teamId, String token, UUID createdBy, Instant now) {
        this.teamId = Objects.requireNonNull(teamId, "teamId");
        renew(token, createdBy, now);
    }

    /** A new token for the same team: the link shared before stops working. */
    public void renew(String token, UUID createdBy, Instant now) {
        this.token = Objects.requireNonNull(token, "token");
        this.createdBy = Objects.requireNonNull(createdBy, "createdBy");
        this.createdAt = Objects.requireNonNull(now, "now");
    }

    public UUID getTeamId() {
        return teamId;
    }

    public String getToken() {
        return token;
    }

    public UUID getCreatedBy() {
        return createdBy;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }
}
