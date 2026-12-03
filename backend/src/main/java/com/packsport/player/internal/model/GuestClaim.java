package com.packsport.player.internal.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.time.Duration;
import java.time.Instant;
import java.util.Objects;
import java.util.UUID;

/**
 * The link to take back a guest's profile (US-52), shared by a match creator or a team captain.
 * One per guest: a new link replaces it. It works once, for 7 days; only the SHA-256 of its
 * token is stored.
 */
@Entity
@Table(name = "guest_claim")
public class GuestClaim {

    /** How long a link works if nobody uses it. */
    public static final Duration VALIDITY = Duration.ofDays(7);

    @Id
    @Column(name = "guest_id", nullable = false, updatable = false)
    private UUID guestId;

    @Column(name = "token_hash", nullable = false)
    private String tokenHash;

    @Column(name = "created_by", nullable = false)
    private UUID createdBy;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "expires_at", nullable = false)
    private Instant expiresAt;

    /** Required by JPA. Not meant to be called by application code. */
    protected GuestClaim() {
    }

    public GuestClaim(UUID guestId, String tokenHash, UUID createdBy, Instant now) {
        this.guestId = Objects.requireNonNull(guestId, "guestId");
        renew(tokenHash, createdBy, now);
    }

    /** A new link for the same guest: the one shared before stops working. */
    public void renew(String tokenHash, UUID createdBy, Instant now) {
        this.tokenHash = Objects.requireNonNull(tokenHash, "tokenHash");
        this.createdBy = Objects.requireNonNull(createdBy, "createdBy");
        this.createdAt = Objects.requireNonNull(now, "now");
        this.expiresAt = now.plus(VALIDITY);
    }

    public boolean isUsable(Instant now) {
        return now.isBefore(expiresAt);
    }

    public UUID getGuestId() {
        return guestId;
    }

    public UUID getCreatedBy() {
        return createdBy;
    }

    public Instant getExpiresAt() {
        return expiresAt;
    }
}
