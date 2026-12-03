package com.packsport.rating.internal.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Objects;
import java.util.UUID;

/**
 * #244: a match whose rating closed before the end of its window, because every player with an
 * account had finished. It closes one window only, the one opened when the score was entered at
 * {@code scoreEnteredAt}: entering the score again opens a new window, left open.
 */
@Entity
@Table(name = "rating_closure")
public class RatingClosure {

    @Id
    @Column(name = "match_id", nullable = false, updatable = false)
    private UUID matchId;

    @Column(name = "score_entered_at", nullable = false)
    private Instant scoreEnteredAt;

    @Column(name = "closed_at", nullable = false)
    private Instant closedAt;

    /** Required by JPA. Not meant to be called by application code. */
    protected RatingClosure() {
    }

    public RatingClosure(UUID matchId, Instant scoreEnteredAt, Instant closedAt) {
        this.matchId = Objects.requireNonNull(matchId, "matchId");
        this.scoreEnteredAt = Objects.requireNonNull(scoreEnteredAt, "scoreEnteredAt");
        this.closedAt = Objects.requireNonNull(closedAt, "closedAt");
    }

    /** Moves the closure to a new window: the score was entered again, and everyone finished again. */
    public void closeAgain(Instant scoreEnteredAt, Instant closedAt) {
        this.scoreEnteredAt = Objects.requireNonNull(scoreEnteredAt, "scoreEnteredAt");
        this.closedAt = Objects.requireNonNull(closedAt, "closedAt");
    }

    /**
     * Whether this closure ends the window opened at {@code scoreEnteredAt}. Compared to the
     * microsecond, the precision PostgreSQL keeps.
     */
    public boolean closes(Instant scoreEnteredAt) {
        return scoreEnteredAt != null && this.scoreEnteredAt.truncatedTo(ChronoUnit.MICROS)
                .equals(scoreEnteredAt.truncatedTo(ChronoUnit.MICROS));
    }

    public UUID getMatchId() {
        return matchId;
    }

    public Instant getClosedAt() {
        return closedAt;
    }
}
