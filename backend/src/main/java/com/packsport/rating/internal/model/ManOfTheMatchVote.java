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
 * One player's vote for the man of the match (US-25): one per voter and match, changeable while
 * the vote is open. The entity checks what it knows (not oneself); the service checks what needs
 * the match (played, open, among the candidates).
 */
@Entity
@Table(name = "man_of_the_match_vote")
@IdClass(ManOfTheMatchVote.Key.class)
public class ManOfTheMatchVote {

    @Id
    @Column(name = "match_id", nullable = false, updatable = false)
    private UUID matchId;

    @Id
    @Column(name = "voter_id", nullable = false, updatable = false)
    private UUID voterId;

    @Column(name = "voted_id", nullable = false)
    private UUID votedId;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    /** Required by JPA. Not meant to be called by application code. */
    protected ManOfTheMatchVote() {
    }

    /** @throws IllegalArgumentException if the player votes for themselves */
    public ManOfTheMatchVote(UUID matchId, UUID voterId, UUID votedId, Instant now) {
        this.matchId = Objects.requireNonNull(matchId, "matchId");
        this.voterId = Objects.requireNonNull(voterId, "voterId");
        this.createdAt = now;
        changeTo(votedId, now);
    }

    /** A new choice, while the vote is open. */
    public void changeTo(UUID votedId, Instant now) {
        if (voterId.equals(votedId)) {
            throw new IllegalArgumentException("A player cannot vote for themselves");
        }
        this.votedId = Objects.requireNonNull(votedId, "votedId");
        this.updatedAt = now;
    }

    public UUID getMatchId() {
        return matchId;
    }

    public UUID getVoterId() {
        return voterId;
    }

    public UUID getVotedId() {
        return votedId;
    }

    /** The composite key: a voter's vote in a match. */
    public static class Key implements Serializable {
        private UUID matchId;
        private UUID voterId;

        protected Key() {
        }

        public Key(UUID matchId, UUID voterId) {
            this.matchId = matchId;
            this.voterId = voterId;
        }

        @Override
        public boolean equals(Object other) {
            return other instanceof Key key && Objects.equals(matchId, key.matchId) && Objects.equals(voterId, key.voterId);
        }

        @Override
        public int hashCode() {
            return Objects.hash(matchId, voterId);
        }
    }
}
