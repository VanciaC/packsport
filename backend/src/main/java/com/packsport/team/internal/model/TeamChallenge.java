package com.packsport.team.internal.model;

import com.packsport.match.MatchScheduler;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.time.Instant;
import java.util.Objects;
import java.util.UUID;

/**
 * One team challenges another to a match to come (US-53). Any member of the challenging team
 * sends it, any member of the challenged team accepts or declines it; accepting creates the match.
 * A challenge nobody answered expires at kickoff: its date says so, nothing is updated.
 */
@Entity
@Table(name = "team_challenge")
public class TeamChallenge {

    /** What the challenge has become. Only the first three are stored; EXPIRED comes from the date. */
    public enum Status { PENDING, ACCEPTED, DECLINED, EXPIRED }

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "challenger_team_id", nullable = false, updatable = false)
    private UUID challengerTeamId;

    @Column(name = "challenged_team_id", nullable = false, updatable = false)
    private UUID challengedTeamId;

    @Column(name = "sent_by", nullable = false, updatable = false)
    private UUID sentBy;

    @Column(name = "played_at", nullable = false, updatable = false)
    private Instant playedAt;

    @Column(updatable = false)
    private String location;

    @Column(name = "players_per_side", nullable = false, updatable = false)
    private int playersPerSide;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Status status;

    @Column(name = "answered_by")
    private UUID answeredBy;

    @Column(name = "answered_at")
    private Instant answeredAt;

    @Column(name = "match_id")
    private UUID matchId;

    /** A center of the list (#89); the location then holds its label. Null for free text or none. */
    @Column(name = "center_id")
    private UUID centerId;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    /** Required by JPA. Not meant to be called by application code. */
    protected TeamChallenge() {
    }

    /**
     * @param location free text, blank for none
     * @throws IllegalArgumentException if a team challenges itself, the match is not to come, the
     *                                  location is too long, or the format is not positive
     */
    public TeamChallenge(UUID challengerTeamId, UUID challengedTeamId, UUID sentBy, Instant playedAt,
            String location, int playersPerSide, Instant now) {
        Objects.requireNonNull(challengerTeamId, "challengerTeamId");
        Objects.requireNonNull(challengedTeamId, "challengedTeamId");
        Objects.requireNonNull(sentBy, "sentBy");
        Objects.requireNonNull(now, "now");
        if (challengerTeamId.equals(challengedTeamId)) {
            throw new IllegalArgumentException("A team cannot challenge itself");
        }
        if (playedAt == null || !playedAt.isAfter(now)) {
            throw new IllegalArgumentException("A challenge is for a match to come");
        }
        if (playersPerSide < 1) {
            throw new IllegalArgumentException("Players per side must be at least 1");
        }
        String trimmed = location == null ? null : location.strip();
        if (trimmed != null && trimmed.length() > MatchScheduler.LOCATION_MAX_LENGTH) {
            throw new IllegalArgumentException("Location must be at most " + MatchScheduler.LOCATION_MAX_LENGTH
                    + " characters");
        }
        this.challengerTeamId = challengerTeamId;
        this.challengedTeamId = challengedTeamId;
        this.sentBy = sentBy;
        this.playedAt = playedAt;
        this.location = trimmed == null || trimmed.isEmpty() ? null : trimmed;
        this.playersPerSide = playersPerSide;
        this.status = Status.PENDING;
        this.createdAt = now;
    }

    /** The status at {@code now}: a pending challenge is expired once kickoff has passed. */
    public UUID getCenterId() {
        return centerId;
    }

    /** Played at a center of the list (#89): the location becomes its label. */
    public void playAt(UUID centerId, String label) {
        this.centerId = Objects.requireNonNull(centerId, "centerId");
        String trimmed = label.strip();
        int max = MatchScheduler.LOCATION_MAX_LENGTH;
        this.location = trimmed.length() > max ? trimmed.substring(0, max).strip() : trimmed;
    }

    public Status statusAt(Instant now) {
        return status == Status.PENDING && !playedAt.isAfter(now) ? Status.EXPIRED : status;
    }

    /** Still waiting for an answer: pending, and before kickoff. */
    public boolean isOpen(Instant now) {
        return statusAt(now) == Status.PENDING;
    }

    /**
     * A member of the challenged team accepts: the match exists.
     *
     * @throws ChallengeClosedException if it was answered already, or kickoff has passed
     */
    public void accept(UUID by, UUID matchId, Instant now) {
        Objects.requireNonNull(matchId, "matchId");
        answer(Status.ACCEPTED, by, now);
        this.matchId = matchId;
    }

    /**
     * A member of the challenged team declines.
     *
     * @throws ChallengeClosedException if it was answered already, or kickoff has passed
     */
    public void decline(UUID by, Instant now) {
        answer(Status.DECLINED, by, now);
    }

    private void answer(Status answer, UUID by, Instant now) {
        Objects.requireNonNull(by, "by");
        if (!isOpen(now)) {
            throw new ChallengeClosedException(statusAt(now));
        }
        this.status = answer;
        this.answeredBy = by;
        this.answeredAt = now;
    }

    public UUID getId() {
        return id;
    }

    public UUID getChallengerTeamId() {
        return challengerTeamId;
    }

    public UUID getChallengedTeamId() {
        return challengedTeamId;
    }

    public UUID getSentBy() {
        return sentBy;
    }

    public Instant getPlayedAt() {
        return playedAt;
    }

    /** Null when none was given. */
    public String getLocation() {
        return location;
    }

    public int getPlayersPerSide() {
        return playersPerSide;
    }

    /** Null until answered. */
    public UUID getAnsweredBy() {
        return answeredBy;
    }

    /** The match created on acceptance; null otherwise. */
    public UUID getMatchId() {
        return matchId;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }
}
