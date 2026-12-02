package com.packsport.rating.internal.model;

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
 * "Pas assez vu" (US-21): a player did not see enough of a teammate to rate them. Not a rating:
 * it carries no value and never weighs on the card, it only tells the app the teammate is dealt
 * with. The service checks what needs the match (played, open).
 */
@Entity
@Table(name = "rating_skip")
@IdClass(RatingSkip.Key.class)
public class RatingSkip {

    @Id
    @Column(name = "match_id", nullable = false, updatable = false)
    private UUID matchId;

    @Id
    @Column(name = "rater_id", nullable = false, updatable = false)
    private UUID raterId;

    @Id
    @Column(name = "skipped_id", nullable = false, updatable = false)
    private UUID skippedId;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    /** Required by JPA. Not meant to be called by application code. */
    protected RatingSkip() {
    }

    /** @throws IllegalArgumentException if the player skips themselves */
    public RatingSkip(UUID matchId, UUID raterId, UUID skippedId, Instant now) {
        if (Objects.equals(raterId, skippedId)) {
            throw new IllegalArgumentException("A player cannot skip themselves");
        }
        this.matchId = Objects.requireNonNull(matchId, "matchId");
        this.raterId = Objects.requireNonNull(raterId, "raterId");
        this.skippedId = Objects.requireNonNull(skippedId, "skippedId");
        this.createdAt = Objects.requireNonNull(now, "now");
    }

    public UUID getMatchId() {
        return matchId;
    }

    public UUID getRaterId() {
        return raterId;
    }

    public UUID getSkippedId() {
        return skippedId;
    }

    /** The composite key: one skip per rater, skipped player and match. */
    public static class Key implements Serializable {
        private UUID matchId;
        private UUID raterId;
        private UUID skippedId;

        protected Key() {
        }

        public Key(UUID matchId, UUID raterId, UUID skippedId) {
            this.matchId = matchId;
            this.raterId = raterId;
            this.skippedId = skippedId;
        }

        @Override
        public boolean equals(Object other) {
            return other instanceof Key key && Objects.equals(matchId, key.matchId)
                    && Objects.equals(raterId, key.raterId) && Objects.equals(skippedId, key.skippedId);
        }

        @Override
        public int hashCode() {
            return Objects.hash(matchId, raterId, skippedId);
        }
    }
}
