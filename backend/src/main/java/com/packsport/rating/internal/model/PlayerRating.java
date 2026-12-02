package com.packsport.rating.internal.model;

import com.packsport.rating.internal.service.RatingCalculator;
import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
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
 * The ratings one player gave another for one match (US-20): one value per category.
 * The rater can send them again while rating is open; the new values replace the old ones.
 * <p>
 * The entity checks what it knows (scale, no self-rating); the service checks what needs
 * the match and the sport (attendance, rating window, category codes).
 */
@Entity
@Table(name = "player_rating")
public class PlayerRating {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "match_id", nullable = false, updatable = false)
    private UUID matchId;

    @Column(name = "rater_id", nullable = false, updatable = false)
    private UUID raterId;

    @Column(name = "rated_id", nullable = false, updatable = false)
    private UUID ratedId;

    // Copied from the match (V16): the card reads the ratings of one sport.
    @Column(name = "sport_code", nullable = false, updatable = false)
    private String sportCode;

    // Map<category code, value>, stored as one row per entry in player_rating_score.
    // Laravel would need a pivot model; JPA maps the table straight to a Map.
    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "player_rating_score", joinColumns = @JoinColumn(name = "rating_id"))
    @MapKeyColumn(name = "category_code")
    // numeric(3,1) in the database (V17); columnDefinition tells Hibernate's schema check so.
    @Column(name = "value", nullable = false, columnDefinition = "numeric(3,1)")
    private Map<String, Double> scores = new HashMap<>();

    // US-58: the rated player sees who gave a signed rating; anonymous by default.
    @Column(name = "signed", nullable = false)
    private boolean signed;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    /** Required by JPA. Not meant to be called by application code. */
    protected PlayerRating() {
    }

    /**
     * @param sportCode the match's sport
     * @param scores    value per category code
     * @throws IllegalArgumentException if the player rates themselves (RG-03), or the scores
     *                                  are empty or outside the scale (RG-06)
     */
    public PlayerRating(
            UUID matchId, String sportCode, UUID raterId, UUID ratedId, Map<String, Double> scores, Instant now) {
        this.matchId = Objects.requireNonNull(matchId, "matchId");
        this.sportCode = Objects.requireNonNull(sportCode, "sportCode");
        this.raterId = Objects.requireNonNull(raterId, "raterId");
        this.ratedId = Objects.requireNonNull(ratedId, "ratedId");
        if (raterId.equals(ratedId)) {
            throw new IllegalArgumentException("A player cannot rate themselves in a match; "
                    + "use the self-assessment instead");
        }
        this.createdAt = now;
        replaceScores(scores, now);
    }

    /**
     * Replaces every value: a category left out is removed.
     *
     * @throws IllegalArgumentException if the scores are empty or a value is outside the scale (RG-06)
     */
    public void replaceScores(Map<String, Double> newScores, Instant now) {
        RatingCalculator.checkScores(newScores);
        // clear() + putAll() rather than a new map: Hibernate keeps tracking the same collection.
        scores.clear();
        scores.putAll(newScores);
        this.updatedAt = now;
    }

    /** US-58: signs the rating, or makes it anonymous again. */
    public void sign(boolean signed, Instant now) {
        this.signed = signed;
        this.updatedAt = now;
    }

    /** The values as {@link ReceivedRating}s, the input of {@link RatingCalculator}. */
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

    public String getSportCode() {
        return sportCode;
    }

    public UUID getRaterId() {
        return raterId;
    }

    public UUID getRatedId() {
        return ratedId;
    }

    public Map<String, Double> getScores() {
        return Map.copyOf(scores);
    }

    public boolean isSigned() {
        return signed;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }
}
