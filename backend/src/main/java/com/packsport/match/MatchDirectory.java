package com.packsport.match;

import com.packsport.match.internal.model.Match;
import com.packsport.match.internal.model.PlayerStat;
import com.packsport.match.internal.repository.MatchRepository;
import com.packsport.sport.PeriodScore;
import com.packsport.sport.Score;
import com.packsport.sport.Side;
import com.packsport.sport.SportCatalog;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.Collection;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.stream.Collectors;

/**
 * Public entry point of the match module for other modules, which get a read-only
 * {@link MatchSummary} instead of the entity.
 */
@Service
@Transactional(readOnly = true)
public class MatchDirectory {

    private final MatchRepository matches;
    private final SportCatalog sports;

    public MatchDirectory(MatchRepository matches, SportCatalog sports) {
        this.matches = matches;
        this.sports = sports;
    }

    public Optional<MatchSummary> findSummary(UUID matchId) {
        return matches.findById(matchId).map(MatchDirectory::toSummary);
    }

    /** The summaries of these matches, by id; an unknown id is left out. */
    public Map<UUID, MatchSummary> findSummaries(Collection<UUID> matchIds) {
        Map<UUID, MatchSummary> summaries = new HashMap<>();
        matches.findAllById(matchIds).forEach(match -> summaries.put(match.getId(), toSummary(match)));
        return summaries;
    }

    /**
     * #396: rating closed early, every player having finished: the match's stats close with it,
     * once no player's answer waits. Called by the rating module, in its transaction.
     */
    @Transactional
    public void noteRatingClosed(UUID matchId, Instant at) {
        // Managed entity: Hibernate writes the change at commit.
        matches.findById(matchId).ifPresent(match -> match.noteRatingClosed(at));
    }

    /** Matches whose score is entered, oldest first: the ones players can rate, or could. */
    public List<MatchSummary> findWithScore() {
        return matches.findByScoreEnteredAtIsNotNullOrderByPlayedAt().stream().map(MatchDirectory::toSummary).toList();
    }

    /**
     * When each of these matches was played, by match id; an unknown id is left out. The
     * rating module filters the card by period with it (RG-18).
     */
    public Map<UUID, Instant> playedAt(Collection<UUID> matchIds) {
        Map<UUID, Instant> playedAt = new HashMap<>();
        matches.findAllById(matchIds).forEach(match -> playedAt.put(match.getId(), match.getPlayedAt()));
        return playedAt;
    }

    /**
     * The matches of a sport the player played in, latest first, with their own stats in each
     * (US-33): the card adds them up over its period.
     */
    public List<PlayedMatch> playedBy(UUID playerId, String sportCode) {
        return matches.findPlayedInSport(playerId, sportCode).stream()
                .map(match -> new PlayedMatch(match.getId(), match.getPlayedAt(), match.getStats().stream()
                        .filter(stat -> stat.getPlayerId().equals(playerId) && stat.getValue() != null)
                        .collect(Collectors.toMap(PlayerStat::getStatCode, PlayerStat::getValue)),
                        resultFor(match, playerId)))
                .toList();
    }

    /**
     * #56: the validated matches of a sport the player played, oldest first, for the badges. A
     * validated match keeps its score for good, and its stats once the rating window is over
     * (#373: they can still be filled in until then, so a badge may follow); one not validated yet
     * is left out.
     */
    public List<ValidatedMatch> validatedPlayedBy(UUID playerId, String sportCode, Instant now) {
        return matches.findPlayedInSport(playerId, sportCode).stream()
                .filter(match -> match.validatedAt(now).isPresent() && match.score().isPresent())
                .sorted(Comparator.comparing(Match::getPlayedAt).thenComparing(Match::getId))
                .map(match -> {
                    Side side = match.sideOf(playerId).orElseThrow();
                    List<PeriodScore> periods = match.score().get().periods();
                    int sideA = periods.stream().mapToInt(PeriodScore::sideA).sum();
                    int sideB = periods.stream().mapToInt(PeriodScore::sideB).sum();
                    return new ValidatedMatch(match.getId(), match.getPlayedAt(), match.getLocation(),
                            side == Side.A ? sideA : sideB, side == Side.A ? sideB : sideA,
                            resultFor(match, playerId), match.getStats().stream()
                                    .filter(stat -> stat.getPlayerId().equals(playerId) && stat.getValue() != null)
                                    .collect(Collectors.toMap(PlayerStat::getStatCode, PlayerStat::getValue)),
                            match.playerIds(side).stream().filter(id -> !id.equals(playerId)).toList());
                })
                .toList();
    }

    /** Won, drawn or lost by the player's side, by the sport's rules; null without a score. */
    private MatchResult resultFor(Match match, UUID playerId) {
        Optional<Side> side = match.sideOf(playerId);
        Optional<Score> score = match.score();
        if (side.isEmpty() || score.isEmpty()) {
            return null;
        }
        return sports.rulesFor(match.getSportCode()).winner(score.get())
                .map(winner -> winner == side.get() ? MatchResult.WIN : MatchResult.LOSS)
                .orElse(MatchResult.DRAW);
    }

    /**
     * Each player's stats in one match, by player id (US-17); players without stats are left out,
     * and so are the stats nobody remembers (#373: they count as zero).
     */
    public Map<UUID, Map<String, Integer>> statsOf(UUID matchId) {
        return matches.findById(matchId)
                .map(match -> match.getStats().stream()
                        .filter(stat -> stat.getValue() != null)
                        .collect(Collectors.groupingBy(PlayerStat::getPlayerId,
                        Collectors.toMap(PlayerStat::getStatCode, PlayerStat::getValue))))
                .orElse(Map.of());
    }

    /**
     * Matches the player attended whose rating opened after {@code since}, latest played first
     * (#269: rating opens once the match is validated, by its creator or by the delay).
     */
    public List<MatchSummary> findAttendedRatingOpenedAfter(UUID playerId, Instant since) {
        return findAttendedRatingOpenedAfter(List.of(playerId), since);
    }

    /** The same for several players at once (#331): the matches at least one of them attended. */
    public List<MatchSummary> findAttendedRatingOpenedAfter(Collection<UUID> playerIds, Instant since) {
        Instant now = Instant.now();
        return matches.findAttendedValidatedWithScoreAfter(playerIds, since, since.minus(Match.VALIDATION_DELAY))
                .stream()
                .filter(match -> match.ratingOpensAt(now).filter(opened -> opened.isAfter(since)).isPresent())
                .map(MatchDirectory::toSummary)
                .toList();
    }

    /**
     * The side a team played in each of its matches (US-53), by match id: the rating module
     * gathers the team's collective ratings with it (US-55). A side composed by hand has no team.
     */
    public Map<UUID, Side> sidesOfTeam(UUID teamId) {
        Map<UUID, Side> sides = new HashMap<>();
        for (Match match : matches.findBySideATeamIdOrSideBTeamId(teamId, teamId)) {
            for (Side side : Side.values()) {
                if (teamId.equals(match.teamId(side))) {
                    sides.put(match.getId(), side);
                }
            }
        }
        return sides;
    }

    /** The stat code of a goal, in every sport that counts goals. */
    private static final String GOALS = "GOALS";

    /**
     * The matches with a score a team played as a side (US-11), latest first: the team's page adds
     * up its record, goals and scorers from them. A side composed by hand has no team. Only the
     * "vérifié" ones (#270): against an opponent team that confirmed it played, and whose score is
     * not contested (#297).
     */
    public List<TeamMatchResult> playedByTeam(UUID teamId) {
        return matches.findBySideATeamIdOrSideBTeamId(teamId, teamId).stream()
                .filter(match -> match.score().isPresent())
                .filter(Match::isVerified)
                .filter(match -> !match.isScoreContested())
                .map(match -> {
                    Side side = teamId.equals(match.teamId(Side.A)) ? Side.A : Side.B;
                    Side other = side == Side.A ? Side.B : Side.A;
                    Score score = match.score().get();
                    int sideA = score.periods().stream().mapToInt(PeriodScore::sideA).sum();
                    int sideB = score.periods().stream().mapToInt(PeriodScore::sideB).sum();
                    MatchResult result = sports.rulesFor(match.getSportCode()).winner(score)
                            .map(winner -> winner == side ? MatchResult.WIN : MatchResult.LOSS)
                            .orElse(MatchResult.DRAW);
                    List<UUID> players = match.playerIds(side);
                    Map<UUID, Integer> goals = match.getStats().stream()
                            .filter(stat -> GOALS.equals(stat.getStatCode()) && stat.countedValue() > 0)
                            .filter(stat -> players.contains(stat.getPlayerId()))
                            .collect(Collectors.toMap(PlayerStat::getPlayerId, PlayerStat::getValue, Integer::sum));
                    return new TeamMatchResult(match.getId(), match.getPlayedAt(), side, match.sideName(other),
                            match.teamId(other), side == Side.A ? sideA : sideB, side == Side.A ? sideB : sideA,
                            result, players, goals);
                })
                .sorted(Comparator.comparing(TeamMatchResult::playedAt).reversed())
                .toList();
    }

    private static MatchSummary toSummary(Match match) {
        Map<UUID, Side> sides = new HashMap<>();
        for (Side side : Side.values()) {
            match.playerIds(side).forEach(playerId -> sides.put(playerId, side));
        }
        return new MatchSummary(match.getId(), match.getSportCode(), match.getPlayedAt(), match.getLocation(),
                match.sideName(Side.A), match.sideName(Side.B), match.getScoreEnteredAt(),
                match.score().map(Score::periods).orElse(List.of()), sides, match.teamId(Side.A),
                match.teamId(Side.B), match.ratingOpensAt(Instant.now()).orElse(null));
    }
}
