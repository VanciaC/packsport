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
import java.util.Map;
import java.util.Objects;
import java.util.UUID;

/**
 * How a player rates themselves in one sport (US-04). Immutable: assessing again creates
 * a new one, so the history is kept. Never mixed with the ratings given by others.
 */
@Entity
@Table(name = "self_assessment")
public class SelfAssessment {

    public static final int COMMENT_MAX_LENGTH = 200;

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "player_id", nullable = false, updatable = false)
    private UUID playerId;

    @Column(name = "sport_code", nullable = false, updatable = false)
    private String sportCode;

    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "self_assessment_score", joinColumns = @JoinColumn(name = "assessment_id"))
    @MapKeyColumn(name = "category_code")
    // No setter changes the values: immutable by design (updatable = false is not allowed
    // on an element collection column, whose join column stays updatable).
    @Column(name = "value", nullable = false, columnDefinition = "numeric(3,1)")
    private Map<String, Double> scores = new HashMap<>();

    @Column(length = COMMENT_MAX_LENGTH, updatable = false)
    private String comment;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    /** Required by JPA. Not meant to be called by application code. */
    protected SelfAssessment() {
    }

    /**
     * @param scores  value per category code; the caller checks the codes against the sport
     * @param comment optional note shown in the history; blank means none
     * @throws IllegalArgumentException if the scores are empty or outside the scale (RG-06),
     *                                  or the comment is too long
     */
    public SelfAssessment(UUID playerId, String sportCode, Map<String, Double> scores, String comment, Instant now) {
        this.playerId = Objects.requireNonNull(playerId, "playerId");
        this.sportCode = Objects.requireNonNull(sportCode, "sportCode");
        RatingCalculator.checkScores(scores);
        this.scores.putAll(scores);
        this.comment = normalizeComment(comment);
        this.createdAt = Objects.requireNonNull(now, "now");
    }

    public UUID getId() {
        return id;
    }

    public UUID getPlayerId() {
        return playerId;
    }

    public String getSportCode() {
        return sportCode;
    }

    public Map<String, Double> getScores() {
        return Map.copyOf(scores);
    }

    /** The player's note, or null when they wrote none. */
    public String getComment() {
        return comment;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    /** Blank becomes null (no comment); otherwise trimmed and length-checked. */
    private static String normalizeComment(String comment) {
        if (comment == null || comment.isBlank()) {
            return null;
        }
        String trimmed = comment.strip();
        if (trimmed.length() > COMMENT_MAX_LENGTH) {
            throw new IllegalArgumentException("Comment must be at most " + COMMENT_MAX_LENGTH + " characters");
        }
        return trimmed;
    }
}
