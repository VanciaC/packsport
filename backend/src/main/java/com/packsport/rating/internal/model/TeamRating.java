package com.packsport.rating.internal.model;

import com.packsport.rating.internal.service.RatingCalculator;
import com.packsport.sport.Side;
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
import jakarta.persistence.MapKeyColumn;
import jakarta.persistence.Table;

import java.time.Instant;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.UUID;

/**
 * The collective rating one player gave a side of a match (US-55): one value per criterion
 * (cohesion, communication...). Their own side, and the other one if they wish. Sending it
 * again while rating is open replaces the values, as for {@link PlayerRating}.
 */
@Entity
@Table(name = "team_rating")
public class TeamRating {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "match_id", nullable = false, updatable = false)
    private UUID matchId;

    @Column(name = "rater_id", nullable = false, updatable = false)
    private UUID raterId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, updatable = false)
    private Side side;

    @Column(name = "sport_code", nullable = false, updatable = false)
    private String sportCode;

    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "team_rating_score", joinColumns = @JoinColumn(name = "rating_id"))
    @MapKeyColumn(name = "category_code")
    @Column(name = "value", nullable = false, columnDefinition = "numeric(3,1)")
    private Map<String, Double> scores = new HashMap<>();

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    /** Required by JPA. Not meant to be called by application code. */
    protected TeamRating() {
    }

    /**
     * @param side   the side rated, the rater's or the other one
     * @param scores value per criterion code
     * @throws IllegalArgumentException if the scores are empty or outside the scale (RG-06)
     */
    public TeamRating(UUID matchId, String sportCode, UUID raterId, Side side, Map<String, Double> scores,
            Instant now) {
        this.matchId = Objects.requireNonNull(matchId, "matchId");
        this.sportCode = Objects.requireNonNull(sportCode, "sportCode");
        this.raterId = Objects.requireNonNull(raterId, "raterId");
        this.side = Objects.requireNonNull(side, "side");
        this.createdAt = now;
        replaceScores(scores, now);
    }

    /**
     * Replaces every value.
     *
     * @throws IllegalArgumentException if the scores are empty or a value is outside the scale (RG-06)
     */
    public void replaceScores(Map<String, Double> newScores, Instant now) {
        RatingCalculator.checkScores(newScores);
        // clear() + putAll(): Hibernate keeps tracking the same collection.
        scores.clear();
        scores.putAll(newScores);
        this.updatedAt = now;
    }

    /**
     * The values as {@link ReceivedRating}s, so the medians and the thresholds of the player
     * card (RG-07 to RG-10) apply to a side as they do to a player.
     */
    public List<ReceivedRating> toReceivedRatings() {
        return scores.entrySet().stream()
                .map(entry -> new ReceivedRating(matchId, raterId, entry.getKey(), entry.getValue()))
                .toList();
    }

    public UUID getId() {
        return id;
    }

    public UUID getMatchId() {
        return matchId;
    }

    public UUID getRaterId() {
        return raterId;
    }

    public Side getSide() {
        return side;
    }

    public String getSportCode() {
        return sportCode;
    }

    public Map<String, Double> getScores() {
        return Map.copyOf(scores);
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }
}
