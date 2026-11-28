package com.packsport.match.internal.model;

import com.packsport.sport.Score;
import com.packsport.sport.Side;
import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OrderColumn;
import jakarta.persistence.Table;

import java.time.Instant;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Objects;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

/**
 * A match between two sides. The entity checks its own rules (each side has between
 * {@code playersPerSide} and {@code playersPerSide + maxSubstitutes} players, a player
 * present only once), so an invalid match can never be saved.
 */
@Entity
@Table(name = "match")
public class Match {

    public static final int LOCATION_MAX_LENGTH = 100;
    public static final int SIDE_NAME_MAX_LENGTH = 30;

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "sport_code", nullable = false, updatable = false)
    private String sportCode;

    @Column(name = "played_at", nullable = false)
    private Instant playedAt;

    @Column(length = LOCATION_MAX_LENGTH)
    private String location;

    @Column(name = "players_per_side", nullable = false)
    private int playersPerSide;

    @Column(name = "max_substitutes", nullable = false)
    private int maxSubstitutes;

    @Column(name = "side_a_name", length = SIDE_NAME_MAX_LENGTH)
    private String sideAName;

    @Column(name = "side_b_name", length = SIDE_NAME_MAX_LENGTH)
    private String sideBName;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    // Always needed with the match, and small (a few players): loaded eagerly.
    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "match_player", joinColumns = @JoinColumn(name = "match_id"))
    private Set<MatchPlayer> players = new HashSet<>();

    // Empty until the score is entered. An ordered list (not a bag), so Hibernate can
    // fetch it eagerly together with the players.
    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "match_score_period", joinColumns = @JoinColumn(name = "match_id"))
    @OrderColumn(name = "period_index")
    private List<ScorePeriod> scorePeriods = new ArrayList<>();

    @Column(name = "score_entered_by")
    private UUID scoreEnteredBy;

    @Column(name = "score_entered_at")
    private Instant scoreEnteredAt;

    /** Required by JPA. Not meant to be called by application code. */
    protected Match() {
    }

    /**
     * @throws IllegalArgumentException if a rule is broken
     */
    public Match(
            String sportCode,
            Instant playedAt,
            String location,
            int playersPerSide,
            int maxSubstitutes,
            Lineup sideA,
            Lineup sideB) {
        if (sportCode == null || sportCode.isBlank()) {
            throw new IllegalArgumentException("Sport code must not be blank");
        }
        if (playedAt == null) {
            throw new IllegalArgumentException("Match date must be set");
        }
        if (playersPerSide < 1) {
            throw new IllegalArgumentException("Players per side must be at least 1");
        }
        if (maxSubstitutes < 0) {
            throw new IllegalArgumentException("Substitutes cannot be negative");
        }
        Objects.requireNonNull(sideA, "sideA");
        Objects.requireNonNull(sideB, "sideB");

        this.sportCode = sportCode;
        this.playedAt = playedAt;
        this.location = normalize(location, LOCATION_MAX_LENGTH, "Location");
        this.playersPerSide = playersPerSide;
        this.maxSubstitutes = maxSubstitutes;
        this.sideAName = normalize(sideA.name(), SIDE_NAME_MAX_LENGTH, "Side name");
        this.sideBName = normalize(sideB.name(), SIDE_NAME_MAX_LENGTH, "Side name");
        if (sideAName != null && sideAName.equalsIgnoreCase(sideBName)) {
            throw new IllegalArgumentException("Both sides cannot have the same name");
        }
        addSide(Side.A, sideA.playerIds());
        addSide(Side.B, sideB.playerIds());
        this.createdAt = Instant.now();
    }

    /** Starters plus substitutes. */
    public int maxPlayersPerSide() {
        return playersPerSide + maxSubstitutes;
    }

    /** Players present on one side, sorted by id so responses are stable. */
    public List<UUID> playerIds(Side side) {
        return players.stream()
                .filter(player -> player.getSide() == side)
                .map(MatchPlayer::getPlayerId)
                .sorted()
                .toList();
    }

    /**
     * Records the final score, replacing any previous one (US-15). The sport's rules
     * must have validated the score before: the entity does not know them.
     * Editable as long as the match exists; score validation (US-16) will lock it.
     *
     * @param enteredBy a player present at the match
     * @param now       when the score is entered
     * @throws IllegalArgumentException if the player did not attend or the match is not played yet
     */
    public void recordScore(Score score, UUID enteredBy, Instant now) {
        Objects.requireNonNull(score, "score");
        if (!attended(enteredBy)) {
            throw new IllegalArgumentException("Player " + enteredBy + " did not attend this match");
        }
        if (now.isBefore(playedAt)) {
            throw new IllegalArgumentException("The score cannot be entered before the match is played");
        }
        scorePeriods.clear();
        score.periods().forEach(period -> scorePeriods.add(new ScorePeriod(period)));
        this.scoreEnteredBy = enteredBy;
        this.scoreEnteredAt = now;
    }

    /** The final score, or empty when nobody entered it yet. */
    public Optional<Score> score() {
        if (scorePeriods.isEmpty()) {
            return Optional.empty();
        }
        return Optional.of(new Score(scorePeriods.stream().map(ScorePeriod::toPeriodScore).toList()));
    }

    public boolean attended(UUID playerId) {
        return players.stream().anyMatch(player -> player.getPlayerId().equals(playerId));
    }

    /** Free name of the side, or null when it uses the default name. */
    public String sideName(Side side) {
        return side == Side.A ? sideAName : sideBName;
    }

    public UUID getId() {
        return id;
    }

    public String getSportCode() {
        return sportCode;
    }

    public Instant getPlayedAt() {
        return playedAt;
    }

    public String getLocation() {
        return location;
    }

    public int getPlayersPerSide() {
        return playersPerSide;
    }

    public int getMaxSubstitutes() {
        return maxSubstitutes;
    }

    public UUID getScoreEnteredBy() {
        return scoreEnteredBy;
    }

    public Instant getScoreEnteredAt() {
        return scoreEnteredAt;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    private void addSide(Side side, List<UUID> playerIds) {
        int size = playerIds == null ? 0 : playerIds.size();
        // Players without the app join as guests (US-12), so a side is always complete.
        if (size < playersPerSide) {
            throw new IllegalArgumentException("Side " + side + " has " + size
                    + " players, at least " + playersPerSide + " needed, guests included");
        }
        if (playerIds.size() > maxPlayersPerSide()) {
            throw new IllegalArgumentException("Side " + side + " has " + playerIds.size()
                    + " players, at most " + maxPlayersPerSide() + " allowed ("
                    + playersPerSide + " + " + maxSubstitutes + " substitutes)");
        }
        for (UUID playerId : playerIds) {
            if (playerId == null) {
                throw new IllegalArgumentException("Player id must not be null");
            }
            // Set.add returns false when the player is already in the match, on either side.
            if (!players.add(new MatchPlayer(playerId, side))) {
                throw new IllegalArgumentException("Player " + playerId + " appears more than once");
            }
        }
    }

    /** Blank becomes null (field not set); otherwise trimmed and length-checked. */
    private static String normalize(String value, int maxLength, String field) {
        if (value == null || value.isBlank()) {
            return null;
        }
        String trimmed = value.strip();
        if (trimmed.length() > maxLength) {
            throw new IllegalArgumentException(field + " must be at most " + maxLength + " characters");
        }
        return trimmed;
    }
}
