package com.packsport.match.internal.model;

import com.packsport.sport.Side;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.IdClass;
import jakarta.persistence.Table;

import java.io.Serializable;
import java.time.Duration;
import java.time.Instant;
import java.util.Objects;
import java.util.UUID;

/**
 * A player invited to one side of a match (US-54, #86), who has not answered. It holds a spot on
 * that side until they accept (they join it), decline, or it expires: at kickoff for a match not
 * played yet; for a match already played (#269, "As-tu joué ce match ?"), {@link #ANSWER_DELAY}
 * after it was sent, or when the match is validated.
 */
@Entity
@Table(name = "match_invitation")
@IdClass(MatchInvitation.Key.class)
public class MatchInvitation {

    /** #269: a player invited to a match already played has this long to answer. */
    public static final Duration ANSWER_DELAY = Duration.ofDays(2);

    @Id
    @Column(name = "match_id", nullable = false, updatable = false)
    private UUID matchId;

    @Id
    @Column(name = "player_id", nullable = false, updatable = false)
    private UUID playerId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, updatable = false)
    private Side side;

    @Column(name = "invited_by", nullable = false, updatable = false)
    private UUID invitedBy;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    /** Required by JPA. Not meant to be called by application code. */
    protected MatchInvitation() {
    }

    public MatchInvitation(UUID matchId, UUID playerId, Side side, UUID invitedBy, Instant now) {
        this.matchId = Objects.requireNonNull(matchId, "matchId");
        this.playerId = Objects.requireNonNull(playerId, "playerId");
        this.side = Objects.requireNonNull(side, "side");
        this.invitedBy = Objects.requireNonNull(invitedBy, "invitedBy");
        this.createdAt = Objects.requireNonNull(now, "now");
    }

    public UUID getMatchId() {
        return matchId;
    }

    public UUID getPlayerId() {
        return playerId;
    }

    public Side getSide() {
        return side;
    }

    public UUID getInvitedBy() {
        return invitedBy;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    /** Sent once the match was played: "As-tu joué ce match ?" (#269). */
    public boolean isAfterPlay(Match match) {
        return !createdAt.isBefore(match.getPlayedAt());
    }

    /** When it can no longer be answered, not counting the match's validation. */
    public Instant expiresAt(Match match) {
        return isAfterPlay(match) ? createdAt.plus(ANSWER_DELAY) : match.getPlayedAt();
    }

    /** It can still be answered, and holds its spot. */
    public boolean isOpen(Match match, Instant now) {
        return now.isBefore(expiresAt(match)) && !match.isValidated(now);
    }

    /** The composite key: one pending invitation per match and player. */
    public static class Key implements Serializable {
        private UUID matchId;
        private UUID playerId;

        protected Key() {
        }

        public Key(UUID matchId, UUID playerId) {
            this.matchId = matchId;
            this.playerId = playerId;
        }

        @Override
        public boolean equals(Object other) {
            return other instanceof Key key && Objects.equals(matchId, key.matchId)
                    && Objects.equals(playerId, key.playerId);
        }

        @Override
        public int hashCode() {
            return Objects.hash(matchId, playerId);
        }
    }
}
