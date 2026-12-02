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
 * US-59 (#188): the last time a player looked at their card in a sport, and what it held then.
 * What was added since is news: a badge, and a new last match shown face down.
 */
@Entity
@Table(name = "card_view")
@IdClass(CardView.Key.class)
public class CardView {

    @Id
    @Column(name = "player_id", nullable = false, updatable = false)
    private UUID playerId;

    @Id
    @Column(name = "sport_code", nullable = false, updatable = false)
    private String sportCode;

    @Column(name = "seen_at", nullable = false)
    private Instant seenAt;

    @Column(name = "seen_rating_count", nullable = false)
    private int seenRatingCount;

    @Column(name = "last_match_id")
    private UUID lastMatchId;

    /** Required by JPA. Not meant to be called by application code. */
    protected CardView() {
    }

    public CardView(UUID playerId, String sportCode) {
        this.playerId = Objects.requireNonNull(playerId, "playerId");
        this.sportCode = Objects.requireNonNull(sportCode, "sportCode");
    }

    /**
     * The player looks at the card now.
     *
     * @param ratingCount ratings the card counts
     * @param lastMatchId the match "Dernier match" shows; null if none
     */
    public void seen(Instant now, int ratingCount, UUID lastMatchId) {
        if (ratingCount < 0) {
            throw new IllegalArgumentException("A rating count cannot be negative, got " + ratingCount);
        }
        this.seenAt = Objects.requireNonNull(now, "now");
        this.seenRatingCount = ratingCount;
        this.lastMatchId = lastMatchId;
    }

    public UUID getPlayerId() {
        return playerId;
    }

    public String getSportCode() {
        return sportCode;
    }

    public Instant getSeenAt() {
        return seenAt;
    }

    public int getSeenRatingCount() {
        return seenRatingCount;
    }

    public UUID getLastMatchId() {
        return lastMatchId;
    }

    /** The composite key: one view per player and sport. */
    public static class Key implements Serializable {
        private UUID playerId;
        private String sportCode;

        /** Required by JPA. */
        protected Key() {
        }

        public Key(UUID playerId, String sportCode) {
            this.playerId = playerId;
            this.sportCode = sportCode;
        }

        @Override
        public boolean equals(Object other) {
            return other instanceof Key key && Objects.equals(playerId, key.playerId)
                    && Objects.equals(sportCode, key.sportCode);
        }

        @Override
        public int hashCode() {
            return Objects.hash(playerId, sportCode);
        }
    }
}
