package com.packsport.notification.internal.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.time.Instant;
import java.util.Objects;
import java.util.UUID;

/**
 * One device of a player that receives pushes (#380): what the browser's
 * {@code PushSubscription.toJSON()} gives, i.e. the URL of its push service (Google, Mozilla,
 * Apple, Microsoft) and the two keys that encrypt a message for that browser only.
 */
@Entity
@Table(name = "push_subscription")
public class PushSubscription {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "player_id", nullable = false)
    private UUID playerId;

    @Column(nullable = false, updatable = false)
    private String endpoint;

    /** The browser's public key (P-256, base64url). */
    @Column(nullable = false)
    private String p256dh;

    /** The browser's authentication secret (16 bytes, base64url). */
    @Column(nullable = false)
    private String auth;

    @Column(name = "user_agent")
    private String userAgent;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    /** Registered again or reached by a push: the device is still around. */
    @Column(name = "last_used_at", nullable = false)
    private Instant lastUsedAt;

    /** Required by JPA. Not meant to be called by application code. */
    protected PushSubscription() {
    }

    public PushSubscription(UUID playerId, String endpoint, String p256dh, String auth, String userAgent,
            Instant now) {
        this.playerId = Objects.requireNonNull(playerId, "playerId");
        this.endpoint = Objects.requireNonNull(endpoint, "endpoint");
        this.p256dh = Objects.requireNonNull(p256dh, "p256dh");
        this.auth = Objects.requireNonNull(auth, "auth");
        this.userAgent = userAgent;
        this.createdAt = Objects.requireNonNull(now, "now");
        this.lastUsedAt = now;
    }

    /**
     * The same browser registers again: new keys if it renewed them, and the player who is logged
     * in now (a shared computer) receives its pushes.
     */
    public void renew(UUID playerId, String p256dh, String auth, String userAgent, Instant now) {
        this.playerId = Objects.requireNonNull(playerId, "playerId");
        this.p256dh = Objects.requireNonNull(p256dh, "p256dh");
        this.auth = Objects.requireNonNull(auth, "auth");
        this.userAgent = userAgent;
        this.lastUsedAt = now;
    }

    /** A push reached the device. */
    public void markUsed(Instant now) {
        lastUsedAt = now;
    }

    public UUID getId() {
        return id;
    }

    public UUID getPlayerId() {
        return playerId;
    }

    public String getEndpoint() {
        return endpoint;
    }

    public String getP256dh() {
        return p256dh;
    }

    public String getAuth() {
        return auth;
    }

    public String getUserAgent() {
        return userAgent;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getLastUsedAt() {
        return lastUsedAt;
    }
}
