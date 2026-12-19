package com.packsport.match.internal.model;

import com.packsport.match.MatchValidatedException;
import com.packsport.sport.Score;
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
import jakarta.persistence.OrderColumn;
import jakarta.persistence.Table;

import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Collection;
import java.util.Collections;
import java.util.Comparator;
import java.util.EnumMap;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import java.util.function.BiConsumer;
import java.util.function.Function;

/**
 * A match between two sides. The entity checks its own rules (each side has between
 * {@code playersPerSide} and {@code playersPerSide + maxSubstitutes} players, a player
 * present only once), so an invalid match can never be saved.
 * <p>
 * Each side is managed by its referent, or by the creator when it has none: only they
 * enter the score and the stats of the players of that side (US-15, US-17).
 */
@Entity
@Table(name = "match")
public class Match {

    public static final int LOCATION_MAX_LENGTH = 100;
    public static final int SIDE_NAME_MAX_LENGTH = 30;

    /** US-16: without the creator's validation, a match validates itself this long after it was created. */
    public static final Duration VALIDATION_DELAY = Duration.ofHours(72);

    /** #270: an app team invited as the opponent has this long to answer. */
    public static final Duration OPPONENT_ANSWER_DELAY = Duration.ofDays(2);

    /** #297: a contested score must be agreed on this long after the contest, or the match is deleted. */
    public static final Duration CONTEST_DELAY = Duration.ofDays(2);

    /**
     * #297: after an agreement the match does not validate itself before this long, so the rating
     * never opens in the past and the stats the new score removed can be entered again.
     */
    public static final Duration AGREEMENT_GRACE = Duration.ofHours(24);

    /**
     * #373: the stats stay open this long after validation, like the rating window
     * (RatingWindow.DURATION, which the match module cannot read): nobody remembers who scored
     * what right away, and rating never waits for them.
     */
    public static final Duration STATS_DELAY = Duration.ofHours(72);

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "sport_code", nullable = false, updatable = false)
    private String sportCode;

    @Column(name = "played_at", nullable = false)
    private Instant playedAt;

    @Column(length = LOCATION_MAX_LENGTH)
    private String location;

    /** The center of the list it is played at (#89); null when the location is free text or none. */
    @Column(name = "center_id")
    private UUID centerId;

    @Column(name = "players_per_side", nullable = false)
    private int playersPerSide;

    @Column(name = "max_substitutes", nullable = false)
    private int maxSubstitutes;

    @Column(name = "side_a_name", length = SIDE_NAME_MAX_LENGTH)
    private String sideAName;

    @Column(name = "side_b_name", length = SIDE_NAME_MAX_LENGTH)
    private String sideBName;

    @Column(name = "created_by", nullable = false, updatable = false)
    private UUID createdBy;

    @Column(name = "side_a_referent_id", updatable = false)
    private UUID sideAReferentId;

    @Column(name = "side_b_referent_id", updatable = false)
    private UUID sideBReferentId;

    @Column(name = "side_a_team_id", updatable = false)
    private UUID sideATeamId;

    // Updatable since #270: an opponent team that declines leaves a side composed by hand.
    @Column(name = "side_b_team_id")
    private UUID sideBTeamId;

    /**
     * #270: when the app team of side B was invited as the opponent, while it has not answered;
     * null once it accepted or the side went back to a side composed by hand.
     */
    @Column(name = "opponent_pending_since")
    private Instant opponentPendingSince;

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

    /** US-16: when the creator validated it; null otherwise (it may still be validated by the delay). */
    @Column(name = "validated_at")
    private Instant validatedAt;

    @Column(name = "validated_by")
    private UUID validatedBy;

    /**
     * #396: when rating closed early, because every player had finished (the rating module tells
     * it); null otherwise. The stats close with it, unless a player's answer still waits.
     */
    @Column(name = "rating_closed_at")
    private Instant ratingClosedAt;

    /** #297: when the opponent team contested the score; null when it is not contested. */
    @Column(name = "score_contested_at")
    private Instant scoreContestedAt;

    @Column(name = "score_proposed_by")
    private UUID scoreProposedBy;

    /** #297: the side that must answer the score proposed. */
    @Enumerated(EnumType.STRING)
    @Column(name = "score_answer_side")
    private Side scoreAnswerSide;

    /** #297: when both sides agreed on a contested score; it is then final. */
    @Column(name = "score_agreed_at")
    private Instant scoreAgreedAt;

    /**
     * #349: since when the opponent team must answer the score side A entered ("Score correct" or
     * "Contester"); null when no answer is waited for.
     */
    @Column(name = "score_answer_since")
    private Instant scoreAnswerSince;

    /** #297: the score proposed while it is contested, else empty. */
    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "match_score_proposal", joinColumns = @JoinColumn(name = "match_id"))
    @OrderColumn(name = "period_index")
    private List<ScorePeriod> proposedPeriods = new ArrayList<>();

    // A Set, like the players: Hibernate can fetch several eager Sets in one query.
    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "match_player_stat", joinColumns = @JoinColumn(name = "match_id"))
    private Set<PlayerStat> stats = new HashSet<>();

    /**
     * #350: the stats players declared for themselves, waiting for their side's manager. Named to
     * come after "players": Hibernate writes the collections in the order of their names, and a
     * declaration needs its player's row.
     */
    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "match_stat_declaration", joinColumns = @JoinColumn(name = "match_id"))
    private Set<StatDeclaration> statDeclarations = new HashSet<>();

    /** #373: the players asked for their stats who have not answered yet. After "players", see above. */
    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "match_stat_request", joinColumns = @JoinColumn(name = "match_id"))
    private Set<StatRequest> statRequests = new HashSet<>();

    /** #373: the players whose declared stats were corrected, until they have seen it. */
    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "match_stat_correction", joinColumns = @JoinColumn(name = "match_id"))
    private Set<StatCorrection> statCorrections = new HashSet<>();

    /** The players someone else put in the match, until they open it. After "players", see above. */
    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "match_player_addition", joinColumns = @JoinColumn(name = "match_id"))
    private Set<PlayerAddition> additions = new HashSet<>();

    /** Required by JPA. Not meant to be called by application code. */
    protected Match() {
    }

    /**
     * @param createdBy the player creating the match; manages the sides without a referent
     * @throws IllegalArgumentException if a rule is broken
     */
    public Match(
            String sportCode,
            Instant playedAt,
            String location,
            int playersPerSide,
            int maxSubstitutes,
            UUID createdBy,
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
        if (createdBy == null) {
            throw new IllegalArgumentException("Match creator must be set");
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
        addSide(Side.A, sideA.playerIds(), sideA.invited());
        addSide(Side.B, sideB.playerIds(), sideB.invited());
        this.createdBy = createdBy;
        this.sideAReferentId = checkReferent(Side.A, sideA.referentId());
        this.sideBReferentId = checkReferent(Side.B, sideB.referentId());
        this.sideATeamId = sideA.teamId();
        this.sideBTeamId = sideB.teamId();
        this.createdAt = Instant.now();
    }

    /**
     * A player who accepted an invitation joins a side (US-54, #86): before kickoff, or on a played
     * match until it is validated (#269: "As-tu joué ce match ?"). The caller checks the
     * invitation is still open.
     *
     * @throws IllegalArgumentException if they are already in the match or the side is full
     * @throws MatchValidatedException  once the match is validated
     */
    public void addPlayer(UUID playerId, Side side, Instant now) {
        Objects.requireNonNull(playerId, "playerId");
        Objects.requireNonNull(side, "side");
        requireNotValidated(now);
        if (side == Side.B && isAwaitingOpponent()) {
            throw new IllegalArgumentException("Side B waits for its team to say who played");
        }
        if (playerIds(side).size() >= maxPlayersPerSide()) {
            throw new IllegalArgumentException("Side " + side + " is full");
        }
        if (!players.add(new MatchPlayer(playerId, side))) {
            throw new IllegalArgumentException("The player is already in the match");
        }
    }

    /**
     * Takes a player out of the match before kickoff (#210): someone who won't come. The side's
     * referent stays, since they manage it. The caller checks who asks: the side's manager.
     *
     * @return the side the player was on
     * @throws IllegalArgumentException if the player is not in the match, is the referent of
     *                                  their side, or the match is already played
     */
    public Side removePlayer(UUID playerId, Instant now) {
        Objects.requireNonNull(playerId, "playerId");
        if (!isUpcoming(now)) {
            throw new IllegalArgumentException("The match is already played");
        }
        Side side = sideOf(playerId)
                .orElseThrow(() -> new IllegalArgumentException("The player is not in the match"));
        if (playerId.equals(referentId(side))) {
            throw new IllegalArgumentException("The referent of side " + side + " manages it and stays in the match");
        }
        // Equality is on the player id, like the table's primary key.
        players.remove(new MatchPlayer(playerId, side));
        additions.removeIf(addition -> addition.getPlayerId().equals(playerId));
        return side;
    }

    /**
     * A player registered by a friend takes themselves out of a match (#269, "Me retirer de ce
     * match"), until it is validated: nobody is kept in a match they did not play. Their stats go
     * with them; if they were their side's referent, the creator manages the side again.
     *
     * @throws IllegalArgumentException if the player is not in the match or created it
     * @throws MatchValidatedException  once the match is validated
     */
    public void withdraw(UUID playerId, Instant now) {
        Objects.requireNonNull(playerId, "playerId");
        requireNotValidated(now);
        if (createdBy.equals(playerId)) {
            throw new IllegalArgumentException("The creator of the match cannot withdraw from it: delete it instead");
        }
        Side side = sideOf(playerId)
                .orElseThrow(() -> new IllegalArgumentException("The player is not in the match"));
        if (playerId.equals(sideAReferentId)) {
            sideAReferentId = null;
        }
        if (playerId.equals(sideBReferentId)) {
            sideBReferentId = null;
        }
        players.remove(new MatchPlayer(playerId, side));
        stats.removeIf(stat -> stat.getPlayerId().equals(playerId));
        statDeclarations.removeIf(declared -> declared.getPlayerId().equals(playerId));
        statRequests.removeIf(request -> request.getPlayerId().equals(playerId));
        statCorrections.removeIf(correction -> correction.getPlayerId().equals(playerId));
        additions.removeIf(addition -> addition.getPlayerId().equals(playerId));
    }

    /** Not played yet: players can still be invited and join. */
    public boolean isUpcoming(Instant now) {
        return playedAt.isAfter(now);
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
     * Who manages a side, entering its score and its players' stats: its referent; the captain and
     * managers of the app team it comes from (#349), whether they played or not; else the creator,
     * except for an opponent team that confirmed it played, which handles its own side.
     *
     * @param teamsRepresented the teams the player captains or manages
     */
    public boolean manages(UUID playerId, Side side, Collection<UUID> teamsRepresented) {
        UUID referent = referentId(side);
        if (playerId.equals(referent)) {
            return true;
        }
        UUID team = representedTeam(side);
        if (team != null && teamsRepresented.contains(team)) {
            return true;
        }
        return referent == null && createdBy.equals(playerId) && !(side == Side.B && isVerified());
    }

    /**
     * #382: everyone {@link #manages(UUID, Side, Collection)} accepts for a side, as the pushes need
     * them: its referent, the captain and managers of its team, else the creator.
     *
     * @param teamManagers the captain and managers of a team, by team id
     */
    public Set<UUID> managersOf(Side side, Function<UUID, Collection<UUID>> teamManagers) {
        Set<UUID> managers = new LinkedHashSet<>();
        UUID referent = referentId(side);
        if (referent != null) {
            managers.add(referent);
        }
        UUID team = representedTeam(side);
        if (team != null) {
            managers.addAll(teamManagers.apply(team));
        }
        if (referent == null && !(side == Side.B && isVerified())) {
            managers.add(createdBy);
        }
        return managers;
    }

    /** {@link #manages(UUID, Side, Collection)} for a player who represents no team. */
    public boolean manages(UUID playerId, Side side) {
        return manages(playerId, side, Set.of());
    }

    /** The team a side answers for: none for side B while its team has not confirmed it played. */
    private UUID representedTeam(Side side) {
        return side == Side.B && isAwaitingOpponent() ? null : teamId(side);
    }

    /**
     * Records the final score, replacing any previous one (US-15). The sport's rules
     * must have validated the score, and the stats against it, before: the entity
     * does not know them. Editable until the match is validated (US-16).
     *
     * @param enteredBy the manager of one of the sides
     * @param now       when the score is entered
     * @param pending   the open invitations of each side (#269): a player invited to a played
     *                  match counts towards the side's size until they answer
     * @throws IllegalArgumentException if the player manages no side, the match is not played yet,
     *                                  or the score is contested, agreed, or the other team's to
     *                                  correct (#297)
     * @throws MatchValidatedException  once the match is validated
     */
    public void recordScore(Score score, UUID enteredBy, Instant now, Map<Side, Long> pending,
            Collection<UUID> teamsRepresented) {
        Objects.requireNonNull(score, "score");
        requireNotValidated(now);
        boolean sideA = manages(enteredBy, Side.A, teamsRepresented);
        boolean sideB = manages(enteredBy, Side.B, teamsRepresented);
        if (!sideA && !sideB) {
            throw new IllegalArgumentException("Only a side referent, or the creator for a side without one, "
                    + "can enter the score");
        }
        if (now.isBefore(playedAt)) {
            throw new IllegalArgumentException("The score cannot be entered before the match is played");
        }
        requireNoContest();
        if (scoreAgreedAt != null) {
            throw new IllegalArgumentException("Both teams agreed on the score: it can no longer change");
        }
        if (!mayReplaceScore(enteredBy, teamsRepresented)) {
            throw new IllegalArgumentException("The score is already entered: contest it with the real one");
        }
        // A match created before kickoff (US-53) may still miss players: complete it first.
        for (Side side : Side.values()) {
            long size = playerIds(side).size() + pending.getOrDefault(side, 0L)
                    // #270: the opponent team will say who played; it counts as complete until then.
                    + (side == Side.B && isAwaitingOpponent() ? playersPerSide : 0);
            if (size < playersPerSide) {
                throw new IllegalArgumentException("Side " + side + " has " + size + " players, at least "
                        + playersPerSide + " needed before the score, guests and pending invitations included");
            }
        }
        scorePeriods.clear();
        score.periods().forEach(period -> scorePeriods.add(new ScorePeriod(period)));
        this.scoreEnteredBy = enteredBy;
        this.scoreEnteredAt = now;
        // #349: entered for side A against a confirmed team, the score waits for its answer; the
        // opponent's own score needs none, the creator validates the match.
        this.scoreAnswerSince = isVerified() && !sideB ? now : null;
    }

    /** {@link #recordScore(Score, UUID, Instant, Map, Collection)} by a player who represents no team. */
    public void recordScore(Score score, UUID enteredBy, Instant now, Map<Side, Long> pending) {
        recordScore(score, enteredBy, now, pending, Set.of());
    }

    /**
     * #297: against a confirmed team, once a score is entered only the creator's side corrects it;
     * the opponent contests it instead, or the two would overwrite each other.
     */
    private boolean mayReplaceScore(UUID playerId, Collection<UUID> teamsRepresented) {
        return scorePeriods.isEmpty() || !isVerified()
                || createdBy.equals(playerId) || manages(playerId, Side.A, teamsRepresented);
    }

    /** #297: this player can enter or correct the score now: what {@link #recordScore} allows. */
    public boolean canEnterScore(UUID playerId, Instant now, Collection<UUID> teamsRepresented) {
        return (manages(playerId, Side.A, teamsRepresented) || manages(playerId, Side.B, teamsRepresented))
                && !isUpcoming(now) && !isValidated(now)
                && !isScoreContested() && scoreAgreedAt == null && mayReplaceScore(playerId, teamsRepresented);
    }

    /** {@link #canEnterScore(UUID, Instant, Collection)} for a player who represents no team. */
    public boolean canEnterScore(UUID playerId, Instant now) {
        return canEnterScore(playerId, now, Set.of());
    }

    /** Records the score of a match without any invitation pending. */
    public void recordScore(Score score, UUID enteredBy, Instant now) {
        recordScore(score, enteredBy, now, Map.of());
    }

    /** The final score, or empty when nobody entered it yet. */
    public Optional<Score> score() {
        if (scorePeriods.isEmpty()) {
            return Optional.empty();
        }
        return Optional.of(new Score(scorePeriods.stream().map(ScorePeriod::toPeriodScore).toList()));
    }

    /**
     * Records the stats of one player, replacing the previous ones (US-17). A stat left
     * out is removed; a null value is kept as unknown ("Je sais plus", #373) and counts as zero.
     * The caller checks the stat codes before. Open until {@link #statsCloseAt(Instant)} (#373).
     *
     * @param stats       value per stat code, null when unknown
     * @param enteredBy   the manager of the player's side
     * @param now         when the stats are entered
     * @param checkTotals the sport's rule for the totals of each side, given the score and the
     *                    totals the match would have; throws to refuse the stats. The entity
     *                    does not know the sport's rules, so the caller passes them.
     * @throws IllegalArgumentException if the player did not attend, the author does not manage
     *                                  the player's side, the score is missing or a value is negative
     * @throws MatchValidatedException  once the stats are closed
     */
    public void recordPlayerStats(
            UUID playerId,
            Map<String, Integer> stats,
            UUID enteredBy,
            Instant now,
            BiConsumer<Score, Map<Side, Map<String, Integer>>> checkTotals) {
        recordPlayerStats(playerId, stats, enteredBy, Set.of(), now, checkTotals);
    }

    /** @param teamsRepresented the teams the author captains or manages (#349) */
    public void recordPlayerStats(
            UUID playerId,
            Map<String, Integer> stats,
            UUID enteredBy,
            Collection<UUID> teamsRepresented,
            Instant now,
            BiConsumer<Score, Map<Side, Map<String, Integer>>> checkTotals) {
        requireStatsOpen(now);
        requireNoContest();
        Side side = sideOf(playerId)
                .orElseThrow(() -> new IllegalArgumentException("Player " + playerId + " did not attend this match"));
        if (!manages(enteredBy, side, teamsRepresented)) {
            throw new IllegalArgumentException("Only the referent of side " + side
                    + ", its team's captain or managers, or the creator, can enter its players' stats");
        }
        // The score bounds the stats (a side's goals), so it comes first.
        Score score = score()
                .orElseThrow(() -> new IllegalArgumentException("Enter the score before the players' stats"));
        requireValidValues(stats);
        checkTotals.accept(score, statTotalsWith(playerId, stats));
        this.stats.removeIf(stat -> stat.getPlayerId().equals(playerId));
        stats.forEach((code, value) -> this.stats.add(new PlayerStat(playerId, code, value, enteredBy, now)));
        // #373: other stats than the ones the player declared are a correction, which they are told.
        Optional<Map<String, Integer>> declared = declarationOf(playerId);
        statCorrections.removeIf(correction -> correction.getPlayerId().equals(playerId));
        if (declared.isPresent() && !declared.get().equals(stats) && !playerId.equals(enteredBy)) {
            statCorrections.add(new StatCorrection(playerId, enteredBy, now));
        }
        // #350: entered by the manager, the stats answer the player's declaration, and #373 the request.
        statDeclarations.removeIf(declaration -> declaration.getPlayerId().equals(playerId));
        statRequests.removeIf(request -> request.getPlayerId().equals(playerId));
    }

    /**
     * #373: the manager of a side asks one of its players for their stats ("Lui demander"); asked
     * again, the request is sent again. The caller checks the player has an account: a guest
     * can't answer.
     *
     * @throws IllegalArgumentException if the player did not attend, is the author, the author does
     *                                  not manage their side, or the score is missing or contested
     * @throws MatchValidatedException  once the stats are closed
     */
    public void askStats(UUID playerId, UUID askedBy, Collection<UUID> teamsRepresented, Instant now) {
        requireStatsOpen(now);
        requireNoContest();
        Side side = sideOf(playerId)
                .orElseThrow(() -> new IllegalArgumentException("Player " + playerId + " did not attend this match"));
        if (playerId.equals(askedBy)) {
            throw new IllegalArgumentException("Enter your own stats instead of asking yourself");
        }
        if (!manages(askedBy, side, teamsRepresented)) {
            throw new IllegalArgumentException("Only the manager of side " + side + " asks its players for their stats");
        }
        if (scorePeriods.isEmpty()) {
            throw new IllegalArgumentException("Enter the score before asking for the players' stats");
        }
        // Equality is on the player: a new request replaces the one already sent.
        statRequests.remove(new StatRequest(playerId, askedBy, now));
        statRequests.add(new StatRequest(playerId, askedBy, now));
    }

    /** #373: the request waiting for this player's answer; empty when they are not asked. */
    public Optional<StatRequest> statRequestOf(UUID playerId) {
        return statRequests.stream().filter(request -> request.getPlayerId().equals(playerId)).findFirst();
    }

    /** #373: the requests waiting for an answer. */
    public Set<StatRequest> getStatRequests() {
        return Collections.unmodifiableSet(statRequests);
    }

    /** #373: the correction of this player's declared stats they have not seen; empty for none. */
    public Optional<StatCorrection> statCorrectionOf(UUID playerId) {
        return statCorrections.stream().filter(correction -> correction.getPlayerId().equals(playerId)).findFirst();
    }

    /** #373: the corrections of declared stats their players have not seen. */
    public Set<StatCorrection> getStatCorrections() {
        return Collections.unmodifiableSet(statCorrections);
    }

    /** #373: how many players of this side were asked for their stats and have not answered. */
    public long statRequestsWaiting(Side side) {
        return statRequests.stream()
                .filter(request -> sideOf(request.getPlayerId()).filter(side::equals).isPresent())
                .count();
    }

    /**
     * Notes the players {@code by} put in the match, so they are told they were (a friend recording
     * the match, a manager saying who played, an accepted challenge). The one who did it and the
     * players no longer in the match are skipped.
     *
     * @return the players noted
     */
    public List<UUID> noteAdded(Collection<UUID> playerIds, UUID by, Instant now) {
        Objects.requireNonNull(by, "by");
        List<UUID> noted = new ArrayList<>();
        for (UUID playerId : new LinkedHashSet<>(playerIds)) {
            if (!playerId.equals(by) && sideOf(playerId).isPresent()
                    && additions.add(new PlayerAddition(playerId, by, now))) {
                noted.add(playerId);
            }
        }
        return noted;
    }

    /** Who put this player in the match, if they have not opened it since; empty otherwise. */
    public Optional<PlayerAddition> additionOf(UUID playerId) {
        return additions.stream().filter(addition -> addition.getPlayerId().equals(playerId)).findFirst();
    }

    /** The player opened the match: being in it is no longer news. */
    public void seeAddition(UUID playerId) {
        additions.removeIf(addition -> addition.getPlayerId().equals(playerId));
    }

    /** #373: the player has seen the correction of their stats: it is no longer news. */
    public void seeStatCorrection(UUID playerId) {
        statCorrections.removeIf(correction -> correction.getPlayerId().equals(playerId));
    }

    /**
     * #373: until when the players' stats can be entered, declared and answered: as long as the
     * rating window, from validation. Empty while the match is not validated (open) or has no
     * score yet.
     */
    public Optional<Instant> statsCloseAt(Instant now) {
        return ratingOpensAt(now).map(opened -> opened.plus(STATS_DELAY));
    }

    /**
     * #373, #396: stats can be entered now: there is a score, the window after validation is not
     * over, and rating did not close early with nothing left to answer.
     */
    public boolean areStatsOpen(Instant now) {
        return !scorePeriods.isEmpty() && !isStatsWindowOver(now) && !isClosedEarlyAndSettled(now);
    }

    /**
     * #396: the rating module tells the match that rating closed early, everyone having finished.
     * The stats then close too, as soon as no declaration and no request waits for an answer: a
     * player who declared then rated is never left without the manager's answer.
     */
    public void noteRatingClosed(Instant at) {
        this.ratingClosedAt = Objects.requireNonNull(at, "at");
    }

    private boolean isStatsWindowOver(Instant now) {
        return statsCloseAt(now).filter(end -> !now.isBefore(end)).isPresent();
    }

    /**
     * Rating closed early for the current window (a score agreed on later opens a new one, #297),
     * and no player's declaration or request waits for an answer.
     */
    private boolean isClosedEarlyAndSettled(Instant now) {
        boolean closedEarly = ratingClosedAt != null
                && ratingOpensAt(now).filter(opened -> !ratingClosedAt.isBefore(opened)).isPresent();
        return closedEarly && statDeclarations.isEmpty() && statRequests.isEmpty();
    }

    /**
     * #350: a player of the match declares their own stats, replacing what they declared before;
     * the manager of their side accepts or corrects them. The caller checks the stat codes and the
     * player's own limits; the side's totals are checked on acceptance, with the stats then
     * entered.
     *
     * @param stats value per stat code, null when the player does not remember it (#373)
     * @throws IllegalArgumentException if the player is not in the match, the score is missing or
     *                                  contested, or a value is negative
     * @throws MatchValidatedException  once the stats are closed
     */
    public void declareStats(UUID playerId, Map<String, Integer> stats, Instant now) {
        requireStatsOpen(now);
        requireNoContest();
        sideOf(playerId).orElseThrow(() -> new IllegalArgumentException("Only a player of the match declares their stats"));
        if (scorePeriods.isEmpty()) {
            throw new IllegalArgumentException("Wait for the score before declaring your stats");
        }
        requireValidValues(stats);
        if (stats.isEmpty()) {
            throw new IllegalArgumentException("Declare each stat, or say you don't remember it");
        }
        statDeclarations.removeIf(declared -> declared.getPlayerId().equals(playerId));
        stats.forEach((code, value) -> statDeclarations.add(new StatDeclaration(playerId, code, value, now)));
        // #373: the player answered the request.
        statRequests.removeIf(request -> request.getPlayerId().equals(playerId));
        statCorrections.removeIf(correction -> correction.getPlayerId().equals(playerId));
    }

    /** #350: what this player declared and waits for an answer; empty when nothing waits. */
    public Optional<Map<String, Integer>> declarationOf(UUID playerId) {
        Map<String, Integer> declared = new HashMap<>();
        statDeclarations.stream()
                .filter(declaration -> declaration.getPlayerId().equals(playerId))
                .forEach(declaration -> declared.put(declaration.getStatCode(), declaration.getValue()));
        return declared.isEmpty() ? Optional.empty() : Optional.of(declared);
    }

    /** #350: the declarations waiting for an answer, as entered. */
    public Set<StatDeclaration> getDeclarations() {
        return Collections.unmodifiableSet(statDeclarations);
    }

    /** #350: how many players of this side wait for an answer to their declaration. */
    public long declarationsWaiting(Side side) {
        return statDeclarations.stream()
                .map(StatDeclaration::getPlayerId)
                .distinct()
                .filter(player -> sideOf(player).filter(side::equals).isPresent())
                .count();
    }

    /**
     * #394: when the latest declaration of the side's players came in; empty without one. A row
     * marked done in a news panel comes back when a newer one arrives.
     */
    public Optional<Instant> latestDeclarationAt(Side side) {
        return statDeclarations.stream()
                .filter(declaration -> sideOf(declaration.getPlayerId()).filter(side::equals).isPresent())
                .map(StatDeclaration::getDeclaredAt)
                .max(Comparator.naturalOrder());
    }

    /**
     * #350: the manager of the player's side accepts their declaration: it becomes their stats,
     * under the same rules as stats entered by hand.
     *
     * @throws IllegalArgumentException if the player declared nothing, or as for
     *                                  {@link #recordPlayerStats(UUID, Map, UUID, Collection, Instant, BiConsumer)}
     */
    public void acceptDeclaration(UUID playerId, UUID by, Collection<UUID> teamsRepresented, Instant now,
            BiConsumer<Score, Map<Side, Map<String, Integer>>> checkTotals) {
        Map<String, Integer> declared = declarationOf(playerId)
                .orElseThrow(() -> new IllegalArgumentException("This player has no stats waiting for an answer"));
        recordPlayerStats(playerId, declared, by, teamsRepresented, now, checkTotals);
    }

    /**
     * #350: the manager of the player's side turns their declaration down; the stats already
     * entered stay.
     *
     * @throws IllegalArgumentException if the player declared nothing or the author does not
     *                                  manage their side
     * @throws MatchValidatedException  once the stats are closed
     */
    public void declineDeclaration(UUID playerId, UUID by, Collection<UUID> teamsRepresented, Instant now) {
        requireStatsOpen(now);
        Side side = sideOf(playerId)
                .orElseThrow(() -> new IllegalArgumentException("Player " + playerId + " did not attend this match"));
        if (!manages(by, side, teamsRepresented)) {
            throw new IllegalArgumentException("Only the manager of side " + side + " answers its players' stats");
        }
        if (!statDeclarations.removeIf(declared -> declared.getPlayerId().equals(playerId))) {
            throw new IllegalArgumentException("This player has no stats waiting for an answer");
        }
    }

    /**
     * US-16: when the match validates itself if its creator does not do it before; later when a
     * contested score was agreed on at the last moment (#297).
     */
    public Instant validatesAt() {
        Instant automatic = createdAt.plus(VALIDATION_DELAY);
        // #349: not before the opponent's time to answer the score is over.
        Instant answered = scoreAnswerBy().orElse(automatic);
        Instant later = answered.isAfter(automatic) ? answered : automatic;
        if (scoreAgreedAt == null) {
            return later;
        }
        Instant afterAgreement = scoreAgreedAt.plus(AGREEMENT_GRACE);
        return afterAgreement.isAfter(later) ? afterAgreement : later;
    }

    /**
     * When the match was validated, by its creator or by the delay; empty while it is not.
     * Like a Laravel accessor: nothing stored for the automatic validation, it follows the clock.
     */
    public Optional<Instant> validatedAt(Instant now) {
        if (validatedAt != null) {
            return Optional.of(validatedAt);
        }
        // #270: not while the opponent team has not answered; it gets an answer before the delay.
        // #297: nor while the score is contested.
        if (isAwaitingOpponent() || isScoreContested() || isAwaitingScoreAnswer(now)) {
            return Optional.empty();
        }
        Instant automatic = validatesAt();
        return now.isBefore(automatic) ? Optional.empty() : Optional.of(automatic);
    }

    public boolean isValidated(Instant now) {
        return validatedAt(now).isPresent();
    }

    /**
     * When rating opens (#269): once the match is confirmed, that is validated with a score; empty
     * before. The score can't change after, so the window opened then never moves.
     */
    public Optional<Instant> ratingOpensAt(Instant now) {
        return scorePeriods.isEmpty() ? Optional.empty() : validatedAt(now);
    }

    /**
     * US-16: the creator validates the score, which can't change afterwards; rating opens at once
     * and the stats stay open until the match closes (#373, #396).
     *
     * @throws IllegalArgumentException if the player is not the creator or there is no score yet
     * @throws MatchValidatedException  if the match is already validated
     */
    public void validate(UUID by, Instant now) {
        if (!createdBy.equals(by)) {
            throw new IllegalArgumentException("Only the creator of the match can validate it");
        }
        requireNotValidated(now);
        if (scorePeriods.isEmpty()) {
            throw new IllegalArgumentException("Enter the score before validating the match");
        }
        if (isAwaitingOpponent()) {
            throw new IllegalArgumentException("Wait for the opponent team to say who played");
        }
        requireNoContest();
        if (isAwaitingScoreAnswer(now)) {
            throw new IllegalArgumentException("Wait for the opponent team to answer the score");
        }
        // A player invited may have declined, or one registered may have withdrawn (#269).
        for (Side side : Side.values()) {
            int size = playerIds(side).size();
            if (size < playersPerSide) {
                throw new IllegalArgumentException("Side " + side + " has " + size + " players, at least "
                        + playersPerSide + " needed to validate the match, guests included");
            }
        }
        this.validatedAt = now;
        this.validatedBy = by;
    }

    /**
     * #270: side B's app team is invited as the opponent: its captain or a manager will say who
     * played. Side B must be empty, and was created counting as complete.
     *
     * @throws IllegalArgumentException if side B has no team or already has players
     */
    public void awaitOpponent(Instant now) {
        if (sideBTeamId == null) {
            throw new IllegalArgumentException("Side B has no team to wait for");
        }
        if (!playerIds(Side.B).isEmpty()) {
            throw new IllegalArgumentException("The opponent team says who played: side B must be empty");
        }
        this.opponentPendingSince = Objects.requireNonNull(now, "now");
    }

    /** #270: side B's team was invited and has not answered, even past the delay. */
    public boolean isAwaitingOpponent() {
        return opponentPendingSince != null;
    }

    /** #270: when the opponent team's request expires; empty when none is pending. */
    public Optional<Instant> opponentAnswerBy() {
        return Optional.ofNullable(opponentPendingSince).map(since -> since.plus(OPPONENT_ANSWER_DELAY));
    }

    /** #270: the opponent team can still answer. */
    public boolean canOpponentAnswer(Instant now) {
        return opponentAnswerBy().filter(now::isBefore).isPresent();
    }

    /**
     * #270: the opponent team accepts, and says who played among its members. A team does not
     * always have its whole squad on the app: the places left up to the format are taken by
     * guests. The caller checks who answers (a captain or manager of the team) and that the
     * players are its members.
     *
     * @param guestIds   guests standing for the players missing up to the format
     * @param referentId the player answering when they played, who then manages side B; else null
     * @throws IllegalArgumentException if no request is open, nobody or too many are ticked, the
     *                                  guests do not make up the format, or a player is already
     *                                  on side A
     */
    public void acceptOpponent(List<UUID> playerIds, List<UUID> guestIds, UUID referentId, Instant now) {
        if (!canOpponentAnswer(now)) {
            throw new IllegalArgumentException("The opponent team can no longer answer");
        }
        List<UUID> distinct = playerIds.stream().distinct().toList();
        if (distinct.isEmpty() || distinct.size() > maxPlayersPerSide()) {
            throw new IllegalArgumentException("Tick between 1 and " + maxPlayersPerSide()
                    + " players who played, got " + distinct.size());
        }
        if (guestIds.size() != Math.max(0, playersPerSide - distinct.size())) {
            throw new IllegalArgumentException("Guests must make up the " + playersPerSide + " players of the format");
        }
        guestIds.forEach(guestId -> players.add(new MatchPlayer(guestId, Side.B)));
        for (UUID playerId : distinct) {
            if (!players.add(new MatchPlayer(playerId, Side.B))) {
                throw new IllegalArgumentException("Player " + playerId + " already plays on side A");
            }
        }
        this.sideBReferentId = referentId != null && distinct.contains(referentId) ? referentId : null;
        this.opponentPendingSince = null;
        // #349: a score entered while the team had not answered waits for its answer now.
        if (!scorePeriods.isEmpty()) {
            this.scoreAnswerSince = now;
        }
    }

    /**
     * #349: the opponent team must still answer the score side A entered: "Score correct" or
     * "Contester", within {@link #CONTEST_DELAY}; past it, the score stands.
     */
    public boolean isAwaitingScoreAnswer(Instant now) {
        return scoreAnswerBy().filter(now::isBefore).isPresent();
    }

    /** #349: until when the opponent team answers the score; empty when no answer is waited for. */
    public Optional<Instant> scoreAnswerBy() {
        if (scoreAnswerSince == null || scoreAgreedAt != null || isScoreContested() || scorePeriods.isEmpty()) {
            return Optional.empty();
        }
        return Optional.of(scoreAnswerSince.plus(CONTEST_DELAY));
    }

    /**
     * #349: the opponent team says the score is right: it is final, as when a contest ends in an
     * agreement. The caller checks the player represents side B.
     *
     * @throws IllegalArgumentException if no answer is waited for
     * @throws MatchValidatedException  once the match is validated
     */
    public void confirmScore(Instant now) {
        requireNotValidated(now);
        if (!isAwaitingScoreAnswer(now)) {
            throw new IllegalArgumentException("No score of this match waits for the opponent's answer");
        }
        this.scoreAgreedAt = now;
        this.scoreAnswerSince = null;
    }

    /**
     * #270: the opponent team declined or did not answer in time: side B becomes a side composed by
     * hand under the same name, filled with guests so the match stays complete. The match is then
     * "non vérifié".
     *
     * @param guestIds the guests standing for the players, as many as the format
     */
    public void composeOpponentByHand(List<UUID> guestIds) {
        if (!isAwaitingOpponent()) {
            throw new IllegalArgumentException("No opponent team is waited for");
        }
        guestIds.forEach(guestId -> players.add(new MatchPlayer(guestId, Side.B)));
        this.sideBTeamId = null;
        this.opponentPendingSince = null;
    }

    /**
     * #270: "vérifié": the opponent is an app team that confirmed it played, by accepting the
     * request or the challenge (US-53). Only then does the match count in the teams' records; a
     * match without a confirmed opponent counts for the players' cards and stats only.
     */
    public boolean isVerified() {
        return sideBTeamId != null && opponentPendingSince == null;
    }

    /**
     * #297: the opponent team can contest the score: it confirmed it played, the score is entered
     * and neither final, agreed on nor contested already. The caller checks who asks.
     */
    public boolean canContestScore(Instant now) {
        return isVerified() && !scorePeriods.isEmpty() && !isValidated(now)
                && !isScoreContested() && scoreAgreedAt == null;
    }

    /**
     * #297: the opponent team contests the score with the real one; the creator must answer. The
     * caller checks the player captains or manages side B's team, and the score against the sport.
     *
     * @throws IllegalArgumentException if it can't be contested, or the score is the same
     * @throws MatchValidatedException  once the match is validated
     */
    public void contestScore(Score real, UUID by, Instant now) {
        requireNotValidated(now);
        if (!canContestScore(now)) {
            throw new IllegalArgumentException("The score of this match cannot be contested");
        }
        if (score().filter(real::equals).isPresent()) {
            throw new IllegalArgumentException("Contest the score with a different one");
        }
        this.scoreContestedAt = Objects.requireNonNull(now, "now");
        // #349: the contest is the answer; its own agreement makes the score final.
        this.scoreAnswerSince = null;
        propose(real, by, Side.A);
    }

    /**
     * #297: the side that must answer proposes another score; the other side answers in turn. The
     * time left does not start again.
     *
     * @param from the side of the player answering, checked by the caller
     * @throws IllegalArgumentException if no contest is open, it is the other side's turn, or the
     *                                  score is the one proposed (accept it instead)
     */
    public void proposeScore(Score other, UUID by, Side from, Instant now) {
        requireTurn(from, now);
        if (proposedScore().filter(other::equals).isPresent()) {
            throw new IllegalArgumentException("This score is the one proposed: accept it");
        }
        propose(other, by, from == Side.A ? Side.B : Side.A);
    }

    /**
     * #297: the side that must answer accepts the score proposed: it becomes the match's, for
     * good. The stats of the sides it no longer fits are removed, to enter again.
     *
     * @param from       the side of the player answering, checked by the caller
     * @param clearStats the sides whose stats don't fit the score proposed, by the sport's rules
     * @throws IllegalArgumentException if no contest is open or it is the other side's turn
     */
    public void acceptScore(Side from, Set<Side> clearStats, Instant now) {
        requireTurn(from, now);
        stats.removeIf(stat -> sideOf(stat.getPlayerId()).filter(clearStats::contains).isPresent());
        scorePeriods.clear();
        scorePeriods.addAll(proposedPeriods);
        this.scoreEnteredBy = scoreProposedBy;
        this.scoreEnteredAt = now;
        this.scoreAgreedAt = now;
        closeContest();
    }

    /** #297: ends a contest nobody can settle any more (the opponent team was deleted); the score stays. */
    public void dropContest() {
        closeContest();
        this.scoreAnswerSince = null;
    }

    private void propose(Score score, UUID by, Side answer) {
        proposedPeriods.clear();
        score.periods().forEach(period -> proposedPeriods.add(new ScorePeriod(period)));
        this.scoreProposedBy = Objects.requireNonNull(by, "by");
        this.scoreAnswerSide = answer;
    }

    private void closeContest() {
        proposedPeriods.clear();
        this.scoreContestedAt = null;
        this.scoreProposedBy = null;
        this.scoreAnswerSide = null;
    }

    private void requireTurn(Side from, Instant now) {
        if (!canAnswerContest(now)) {
            throw new IllegalArgumentException("No contested score can be answered on this match");
        }
        if (scoreAnswerSide != from) {
            throw new IllegalArgumentException("The other team must answer the score proposed");
        }
    }

    private void requireNoContest() {
        if (isScoreContested()) {
            throw new IllegalArgumentException("The score is contested: wait for both teams to agree");
        }
    }

    /** #297: the score is contested and not agreed on, even past the delay. */
    public boolean isScoreContested() {
        return scoreContestedAt != null;
    }

    /** #297: until when both sides can agree; empty when the score is not contested. */
    public Optional<Instant> contestEndsAt() {
        return Optional.ofNullable(scoreContestedAt).map(since -> since.plus(CONTEST_DELAY));
    }

    /** #297: a contest is open and its time is not over. */
    public boolean canAnswerContest(Instant now) {
        return contestEndsAt().filter(now::isBefore).isPresent();
    }

    /** #297: the score proposed, waiting for the answer of {@link #scoreAnswerSide()}. */
    public Optional<Score> proposedScore() {
        return proposedPeriods.isEmpty() ? Optional.empty()
                : Optional.of(new Score(proposedPeriods.stream().map(ScorePeriod::toPeriodScore).toList()));
    }

    /** #297: the side that must answer; null when the score is not contested. */
    public Side scoreAnswerSide() {
        return scoreAnswerSide;
    }

    /** #297: who proposed the score to answer; null when the score is not contested. */
    public UUID getScoreProposedBy() {
        return scoreProposedBy;
    }

    /** #297: when both sides agreed on a contested score; null otherwise. */
    public Instant getScoreAgreedAt() {
        return scoreAgreedAt;
    }

    private void requireNotValidated(Instant now) {
        if (isValidated(now)) {
            throw new MatchValidatedException();
        }
    }

    /** #373: the stats close at the end of the rating window, not at validation; #396 or once everyone rated. */
    private void requireStatsOpen(Instant now) {
        if (isStatsWindowOver(now)) {
            throw MatchValidatedException.statsClosed();
        }
        if (isClosedEarlyAndSettled(now)) {
            throw MatchValidatedException.statsClosedEarly();
        }
    }

    /** #349: a player of this side has stats entered. */
    public boolean hasStats(Side side) {
        return stats.stream().anyMatch(stat -> sideOf(stat.getPlayerId()).filter(side::equals).isPresent());
    }

    /** Stats of every player who has some, as entered. */
    public Set<PlayerStat> getStats() {
        return Set.copyOf(stats);
    }

    /** The stats of each player who has some, by player then by stat code. */
    public Map<UUID, Map<String, Integer>> statsByPlayer() {
        Map<UUID, Map<String, Integer>> byPlayer = new HashMap<>();
        for (PlayerStat stat : stats) {
            byPlayer.computeIfAbsent(stat.getPlayerId(), id -> new HashMap<>())
                    .put(stat.getStatCode(), stat.getValue());
        }
        return byPlayer;
    }

    /** Sum of each stat over the players of each side. Sides without stats are absent. */
    public Map<Side, Map<String, Integer>> statTotals() {
        return totals(stats);
    }

    /** Same as {@link #statTotals()}, as if this attending player's stats were replaced by these ones. */
    private Map<Side, Map<String, Integer>> statTotalsWith(UUID playerId, Map<String, Integer> playerStats) {
        List<PlayerStat> simulated = new ArrayList<>(stats);
        simulated.removeIf(stat -> stat.getPlayerId().equals(playerId));
        // Never saved: only used to compute the totals.
        playerStats.forEach((code, value) -> simulated.add(new PlayerStat(playerId, code, value, null, null)));
        return totals(simulated);
    }

    public boolean attended(UUID playerId) {
        return sideOf(playerId).isPresent();
    }

    public Optional<Side> sideOf(UUID playerId) {
        return players.stream()
                .filter(player -> player.getPlayerId().equals(playerId))
                .map(MatchPlayer::getSide)
                .findFirst();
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

    public UUID getCenterId() {
        return centerId;
    }

    /**
     * Played at a center of the list (#89): the location becomes its label, cut to
     * {@link #LOCATION_MAX_LENGTH}, so every screen showing the location shows the center.
     */
    public void playAt(UUID centerId, String label) {
        this.centerId = Objects.requireNonNull(centerId, "centerId");
        String trimmed = label.strip();
        this.location = trimmed.length() > LOCATION_MAX_LENGTH ? trimmed.substring(0, LOCATION_MAX_LENGTH).strip() : trimmed;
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

    public UUID getCreatedBy() {
        return createdBy;
    }

    /** Referent chosen for a side, or null when the creator manages it. */
    public UUID referentId(Side side) {
        return side == Side.A ? sideAReferentId : sideBReferentId;
    }

    /** The team a side came from (US-53), or null for a side composed by hand. */
    public UUID teamId(Side side) {
        return side == Side.A ? sideATeamId : sideBTeamId;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    private void addSide(Side side, List<UUID> playerIds, int invited) {
        int size = (playerIds == null ? 0 : playerIds.size()) + invited;
        // Players without the app join as guests (US-12), so a played side is always complete. A
        // match to come (a challenge, US-53) is completed until kickoff, and checked at the score.
        if (size < playersPerSide && !isUpcoming(Instant.now())) {
            throw new IllegalArgumentException("Side " + side + " has " + size
                    + " players, at least " + playersPerSide + " needed, guests and invited players included");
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

    private UUID checkReferent(Side side, UUID referentId) {
        if (referentId != null && sideOf(referentId).filter(s -> s == side).isEmpty()) {
            throw new IllegalArgumentException("The referent of side " + side + " must play on that side");
        }
        return referentId;
    }

    private static void requireValidValues(Map<String, Integer> stats) {
        stats.forEach((code, value) -> {
            // #373: null is an answer, "Je sais plus".
            if (value != null && value < 0) {
                throw new IllegalArgumentException("Stat " + code + " must be zero or more, got " + value);
            }
        });
    }

    private Map<Side, Map<String, Integer>> totals(Collection<PlayerStat> stats) {
        Map<Side, Map<String, Integer>> totals = new EnumMap<>(Side.class);
        for (PlayerStat stat : stats) {
            // Stats only exist for attending players (checked when recorded, and by the foreign key).
            Side side = sideOf(stat.getPlayerId()).orElseThrow();
            totals.computeIfAbsent(side, s -> new HashMap<>()).merge(stat.getStatCode(), stat.countedValue(), Integer::sum);
        }
        return totals;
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
