package com.packsport.match;

import com.packsport.match.internal.model.Match;
import com.packsport.match.internal.model.PlayerStat;
import com.packsport.match.internal.repository.MatchRepository;
import com.packsport.sport.Score;
import com.packsport.sport.Side;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.Collection;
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

    public MatchDirectory(MatchRepository matches) {
        this.matches = matches;
    }

    public Optional<MatchSummary> findSummary(UUID matchId) {
        return matches.findById(matchId).map(MatchDirectory::toSummary);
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
                        .filter(stat -> stat.getPlayerId().equals(playerId))
                        .collect(Collectors.toMap(PlayerStat::getStatCode, PlayerStat::getValue))))
                .toList();
    }

    /** Each player's stats in one match, by player id (US-17); players without stats are left out. */
    public Map<UUID, Map<String, Integer>> statsOf(UUID matchId) {
        return matches.findById(matchId)
                .map(match -> match.getStats().stream().collect(Collectors.groupingBy(PlayerStat::getPlayerId,
                        Collectors.toMap(PlayerStat::getStatCode, PlayerStat::getValue))))
                .orElse(Map.of());
    }

    /** Matches the player attended whose score was entered after {@code since}, latest played first. */
    public List<MatchSummary> findAttendedWithScoreEnteredAfter(UUID playerId, Instant since) {
        return matches.findAttendedWithScoreEnteredAfter(playerId, since).stream()
                .map(MatchDirectory::toSummary)
                .toList();
    }

    private static MatchSummary toSummary(Match match) {
        Map<UUID, Side> sides = new HashMap<>();
        for (Side side : Side.values()) {
            match.playerIds(side).forEach(playerId -> sides.put(playerId, side));
        }
        return new MatchSummary(match.getId(), match.getSportCode(), match.getPlayedAt(), match.getLocation(),
                match.sideName(Side.A), match.sideName(Side.B), match.getScoreEnteredAt(),
                match.score().map(Score::periods).orElse(List.of()), sides);
    }
}
