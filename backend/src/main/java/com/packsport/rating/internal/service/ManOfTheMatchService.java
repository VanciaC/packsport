package com.packsport.rating.internal.service;

import com.packsport.match.MatchDirectory;
import com.packsport.match.MatchSummary;
import com.packsport.player.PlayerDirectory;
import com.packsport.player.PlayerProfile;
import com.packsport.rating.internal.model.ManOfTheMatchVote;
import com.packsport.rating.internal.repository.ManOfTheMatchVoteRepository;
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
 * The man of the match (US-25, #45). Each player who played votes once per match, and may change
 * their vote while it is open: the ratings' window, 72 h from the score. The candidates are the
 * players of the winning side, or everyone after a draw; never oneself. The man of the match is
 * the most voted player, every one of them on a tie (user's decisions).
 */
@Service
@Transactional(readOnly = true)
public class ManOfTheMatchService {

    private final ManOfTheMatchVoteRepository votes;
    private final MatchDirectory matches;
    private final PlayerDirectory players;
    private final SportCatalog sports;
    private final RatingWindows windows;

    public ManOfTheMatchService(ManOfTheMatchVoteRepository votes, MatchDirectory matches,
            PlayerDirectory players, SportCatalog sports, RatingWindows windows) {
        this.windows = windows;
        this.votes = votes;
        this.matches = matches;
        this.players = players;
        this.sports = sports;
    }

    /**
     * Votes, or changes the vote, for the man of the match.
     *
     * @return empty if no match has this id
     * @throws RatingClosedException     if there is no score yet or the vote is over
     * @throws IllegalArgumentException if the voter did not play, or the player is not a candidate
     */
    @Transactional
    public Optional<ManOfTheMatchBallot> vote(UUID matchId, UUID voterId, UUID votedId) {
        return matches.findSummary(matchId).map(match -> {
            Instant now = Instant.now();
            if (!windows.isOpen(match, now)) {
                throw new RatingClosedException(match.isConfirmed()
                        ? "The vote for this match is over" : "The vote opens once the match is validated");
            }
            if (!match.attended(voterId)) {
                throw new IllegalArgumentException("Only a player of the match can vote");
            }
            if (voterId.equals(votedId)) {
                throw new IllegalArgumentException("A player cannot vote for themselves");
            }
            // US-06: a player who deleted their account is no longer a candidate.
            if (players.isDeleted(votedId)) {
                throw new IllegalArgumentException("This player deleted their account");
            }
            if (!candidatesOf(match).contains(votedId)) {
                throw new IllegalArgumentException(winner(match).isPresent()
                        ? "The man of the match is a player of the winning team"
                        : "The man of the match is a player of the match");
            }
            votes.findByMatchIdAndVoterId(matchId, voterId).ifPresentOrElse(
                    vote -> vote.changeTo(votedId, now),
                    () -> votes.save(new ManOfTheMatchVote(matchId, voterId, votedId, now)));
            votes.flush();
            return ballot(match, voterId, now);
        });
    }

    /** The vote of a match as this player sees it, or empty if no match has this id. */
    public Optional<ManOfTheMatchBallot> ballot(UUID matchId, UUID viewerId) {
        return matches.findSummary(matchId).map(match -> ballot(match, viewerId, Instant.now()));
    }

    /**
     * How many of these matches the player was man of the match in (ties included), for the card.
     */
    public int titlesOf(UUID playerId, Collection<UUID> matchIds) {
        if (matchIds.isEmpty()) {
            return 0;
        }
        Map<UUID, List<ManOfTheMatchVote>> byMatch = votes.findByMatchIdIn(matchIds).stream()
                .collect(Collectors.groupingBy(ManOfTheMatchVote::getMatchId));
        return (int) byMatch.values().stream().filter(matchVotes -> leaders(matchVotes).contains(playerId)).count();
    }

    /**
     * The men of the match of these matches (US-11), ties included, by match id; a match without
     * votes is left out.
     */
    public Map<UUID, List<UUID>> winnersOf(Collection<UUID> matchIds) {
        if (matchIds.isEmpty()) {
            return Map.of();
        }
        Map<UUID, List<UUID>> winners = new HashMap<>();
        votes.findByMatchIdIn(matchIds).stream()
                .collect(Collectors.groupingBy(ManOfTheMatchVote::getMatchId))
                .forEach((matchId, matchVotes) -> {
                    List<UUID> leaders = leaders(matchVotes);
                    if (!leaders.isEmpty()) {
                        winners.put(matchId, leaders);
                    }
                });
        return winners;
    }

    /** The most voted players, all of them on a tie; empty without votes. */
    static List<UUID> leaders(Collection<ManOfTheMatchVote> matchVotes) {
        Map<UUID, Long> counts = matchVotes.stream()
                .collect(Collectors.groupingBy(ManOfTheMatchVote::getVotedId, Collectors.counting()));
        long top = counts.values().stream().mapToLong(Long::longValue).max().orElse(0);
        return counts.entrySet().stream()
                .filter(entry -> entry.getValue() == top && top > 0)
                .map(Map.Entry::getKey)
                .sorted()
                .toList();
    }

    private ManOfTheMatchBallot ballot(MatchSummary match, UUID viewerId, Instant now) {
        List<ManOfTheMatchVote> matchVotes = votes.findByMatchId(match.id());
        Map<UUID, Long> counts = matchVotes.stream()
                .collect(Collectors.groupingBy(ManOfTheMatchVote::getVotedId, Collectors.counting()));
        Map<UUID, Map<String, Integer>> stats = matches.statsOf(match.id());
        List<UUID> eligible = candidatesOf(match).stream().filter(id -> !id.equals(viewerId)).toList();
        Map<UUID, PlayerProfile> profiles = players.findProfiles(eligible);
        List<ManOfTheMatchBallot.Candidate> candidates = eligible.stream()
                .filter(profiles::containsKey)
                .filter(id -> !profiles.get(id).deleted())
                .map(id -> new ManOfTheMatchBallot.Candidate(profiles.get(id), match.sideOf(id).orElseThrow(),
                        stats.getOrDefault(id, Map.of()), counts.getOrDefault(id, 0L).intValue()))
                // The most voted first, then by name: the race reads at a glance.
                .sorted(Comparator.comparingInt(ManOfTheMatchBallot.Candidate::votes).reversed()
                        .thenComparing(candidate -> candidate.player().displayName(), String.CASE_INSENSITIVE_ORDER))
                .toList();
        UUID myVote = matchVotes.stream().filter(vote -> vote.getVoterId().equals(viewerId))
                .map(ManOfTheMatchVote::getVotedId).findFirst().orElse(null);
        return new ManOfTheMatchBallot(match.id(), windows.isOpen(match, now),
                windows.closesAt(match).orElse(null), winner(match).orElse(null), myVote,
                candidates, leaders(matchVotes));
    }

    /** The players one can vote for: the winning side's, or everyone after a draw or without a score. */
    private List<UUID> candidatesOf(MatchSummary match) {
        return winner(match).map(match::playersOf).orElseGet(() -> match.sides().keySet().stream().toList());
    }

    private Optional<Side> winner(MatchSummary match) {
        if (!match.hasScore() || match.score().isEmpty()) {
            return Optional.empty();
        }
        return sports.rulesFor(match.sportCode()).winner(new Score(match.score()));
    }
}
