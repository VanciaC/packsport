package com.packsport.account.internal.model;

import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.Table;

import java.time.Instant;
import java.util.EnumSet;
import java.util.HashSet;
import java.util.Locale;
import java.util.Objects;
import java.util.Set;
import java.util.UUID;

/** The credentials a player logs in with (#15, US-01). The identity lives in the player module. */
@Entity
@Table(name = "account")
public class Account {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "player_id", nullable = false, updatable = false, unique = true)
    private UUID playerId;

    @Column(nullable = false)
    private String email;

    @Column(name = "password_hash", nullable = false)
    private String passwordHash;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    /** Null until the player clicks the link of the confirmation email (US-01). */
    @Column(name = "email_verified_at")
    private Instant emailVerifiedAt;

    /**
     * #371: the tips the player has already seen, on any device. Loaded with the account: GET /api/me
     * reads them after the service's transaction has ended, and there are five at most.
     */
    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "account_tip", joinColumns = @JoinColumn(name = "account_id"))
    @Column(name = "tip", nullable = false)
    @Enumerated(EnumType.STRING)
    private Set<Tip> seenTips = new HashSet<>();

    /** Required by JPA. Not meant to be called by application code. */
    protected Account() {
    }

    /**
     * @param passwordHash already hashed: the entity never sees the password
     */
    public Account(UUID playerId, String email, String passwordHash) {
        this.playerId = Objects.requireNonNull(playerId, "playerId");
        this.email = normalizeEmail(email);
        this.passwordHash = Objects.requireNonNull(passwordHash, "passwordHash");
        this.createdAt = Instant.now();
    }

    /** Emails are compared without regard to case or surrounding spaces. */
    public static String normalizeEmail(String email) {
        if (email == null || email.isBlank()) {
            throw new IllegalArgumentException("Email must not be blank");
        }
        return email.strip().toLowerCase(Locale.ROOT);
    }

    /** Keeps the first confirmation date if the email is confirmed again. */
    public void confirmEmail(Instant now) {
        if (emailVerifiedAt == null) {
            emailVerifiedAt = now;
        }
    }

    public boolean isEmailVerified() {
        return emailVerifiedAt != null;
    }

    /**
     * @param newPasswordHash already hashed: the entity never sees the password
     */
    public void changePassword(String newPasswordHash) {
        this.passwordHash = Objects.requireNonNull(newPasswordHash, "newPasswordHash");
    }

    /** Seeing a tip again changes nothing. */
    public void markTipSeen(Tip tip) {
        seenTips.add(Objects.requireNonNull(tip, "tip"));
    }

    /** A copy, in the order of {@link Tip}. */
    public Set<Tip> getSeenTips() {
        return seenTips.isEmpty() ? EnumSet.noneOf(Tip.class) : EnumSet.copyOf(seenTips);
    }

    public UUID getId() {
        return id;
    }

    public UUID getPlayerId() {
        return playerId;
    }

    public String getEmail() {
        return email;
    }

    public String getPasswordHash() {
        return passwordHash;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    /** Null while the email is not confirmed. */
    public Instant getEmailVerifiedAt() {
        return emailVerifiedAt;
    }
}
