package com.packsport.friend.internal.model;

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
 * A friend request between two players, then their friendship once the other one accepts (#86).
 * One row per pair, whoever asked. Like a Laravel pivot with a status, except the pending state is
 * just {@code acceptedAt == null}.
 */
@Entity
@Table(name = "friendship")
public class Friendship {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "requester_id", nullable = false, updatable = false)
    private UUID requesterId;

    @Column(name = "addressee_id", nullable = false, updatable = false)
    private UUID addresseeId;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "accepted_at")
    private Instant acceptedAt;

    /** #357: the requester saw that the request was accepted; true until it is. */
    @Column(name = "acceptance_seen", nullable = false)
    private boolean acceptanceSeen = true;

    /** Required by JPA. Not meant to be called by application code. */
    protected Friendship() {
    }

    /** @throws IllegalArgumentException if a player asks themselves */
    public Friendship(UUID requesterId, UUID addresseeId, Instant now) {
        this.requesterId = Objects.requireNonNull(requesterId, "requesterId");
        this.addresseeId = Objects.requireNonNull(addresseeId, "addresseeId");
        if (requesterId.equals(addresseeId)) {
            throw new IllegalArgumentException("A player cannot be their own friend");
        }
        this.createdAt = Objects.requireNonNull(now, "now");
    }

    /**
     * The addressee accepts; accepting twice changes nothing.
     *
     * @throws IllegalArgumentException if the player is not the one who was asked
     */
    public void accept(UUID by, Instant now) {
        if (!addresseeId.equals(by)) {
            throw new IllegalArgumentException("Only the player who was asked can accept");
        }
        if (acceptedAt == null) {
            acceptedAt = now;
            acceptanceSeen = false;
        }
    }

    /** #357: accepted, and the requester has not seen it yet. */
    public boolean isAcceptanceNewFor(UUID playerId) {
        return isAccepted() && !acceptanceSeen && requesterId.equals(playerId);
    }

    /** #357: the requester saw the acceptance. */
    public void markAcceptanceSeen() {
        acceptanceSeen = true;
    }

    public boolean isAccepted() {
        return acceptedAt != null;
    }

    /** The other player of the pair. */
    public UUID other(UUID playerId) {
        return requesterId.equals(playerId) ? addresseeId : requesterId;
    }

    public UUID getId() {
        return id;
    }

    public UUID getRequesterId() {
        return requesterId;
    }

    public UUID getAddresseeId() {
        return addresseeId;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getAcceptedAt() {
        return acceptedAt;
    }
}
