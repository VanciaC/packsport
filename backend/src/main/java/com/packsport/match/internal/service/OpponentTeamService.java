package com.packsport.match.internal.service;

import com.packsport.match.TeamRosters;
import com.packsport.match.internal.model.Match;
import com.packsport.match.internal.repository.MatchRepository;
import com.packsport.sport.Side;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

/**
 * #270: an app team invited as the opponent of a leisure match answers. Its captain or a manager
 * accepts and ticks who played among its members, or declines; after
 * {@link Match#OPPONENT_ANSWER_DELAY} without an answer, the request expires. Declined or
 * expired, side B becomes a side composed by hand and the match is "non vérifié".
 */
@Service
@Transactional(readOnly = true)
public class OpponentTeamService {

    private final MatchRepository matches;
    private final TeamRosters rosters;
    private final OpponentFallback fallback;
    private final MatchNotices notices;

    OpponentTeamService(MatchRepository matches, TeamRosters rosters, OpponentFallback fallback, MatchNotices notices) {
        this.matches = matches;
        this.rosters = rosters;
        this.fallback = fallback;
        this.notices = notices;
    }

    /** The requests the player can answer for one of the teams they captain or manage, latest first. */
    public List<Match> requestsFor(UUID playerId) {
        List<UUID> teams = rosters.managedBy(playerId);
        if (teams.isEmpty()) {
            return List.of();
        }
        Instant now = Instant.now();
        return matches.findBySideBTeamIdInAndOpponentPendingSinceIsNotNullOrderByPlayedAtDesc(teams).stream()
                .filter(match -> match.canOpponentAnswer(now))
                .toList();
    }

    /**
     * The team accepts and says who played; guests make up the format if fewer members played.
     *
     * @return the match, or empty if no match has this id
     * @throws NotOpponentManagerException if the player does not captain or manage side B's team
     * @throws IllegalArgumentException    if no request is open, a player is not a member of the
     *                                     team, or nobody or too many are ticked
     */
    @Transactional
    public Optional<Match> accept(UUID matchId, UUID by, List<UUID> playerIds) {
        return matches.findById(matchId).map(match -> {
            TeamRosters.Roster team = answeringTeam(match, by);
            playerIds.stream()
                    .filter(playerId -> !team.memberIds().contains(playerId))
                    .findAny()
                    .ifPresent(playerId -> {
                        throw new IllegalArgumentException("Player " + playerId + " is not a member of " + team.name());
                    });
            long ticked = playerIds.stream().distinct().count();
            // Checked before creating guests: they would be saved for nothing.
            if (ticked == 0 || ticked > match.maxPlayersPerSide()) {
                throw new IllegalArgumentException("Tick between 1 and " + match.maxPlayersPerSide()
                        + " players who played, got " + ticked);
            }
            List<UUID> guests = fallback.guests((int) Math.max(0, match.getPlayersPerSide() - ticked));
            Instant now = Instant.now();
            match.acceptOpponent(playerIds, guests, by, now);
            // The players the manager ticked are told they were put in the match.
            notices.added(match, match.noteAdded(playerIds, by, now), by, now);
            return match;
        });
    }

    /**
     * The team declines: side B becomes a side composed by hand under the same name.
     *
     * @return the match, or empty if no match has this id
     * @throws NotOpponentManagerException if the player does not captain or manage side B's team
     * @throws IllegalArgumentException    if no request is open
     */
    @Transactional
    public Optional<Match> decline(UUID matchId, UUID by) {
        return matches.findById(matchId).map(match -> {
            answeringTeam(match, by);
            if (!match.canOpponentAnswer(Instant.now())) {
                throw new IllegalArgumentException("The opponent team can no longer answer");
            }
            fallback.composeByHand(match);
            return match;
        });
    }

    /** Composes by hand the sides whose team let the request expire; how many there were. */
    @Transactional
    public int settleExpired() {
        Instant now = Instant.now();
        List<Match> expired = matches.findByOpponentPendingSinceBefore(now.minus(Match.OPPONENT_ANSWER_DELAY));
        expired.forEach(match -> fallback.settleIfExpired(match, now));
        return expired.size();
    }

    private TeamRosters.Roster answeringTeam(Match match, UUID by) {
        if (!match.isAwaitingOpponent()) {
            throw new IllegalArgumentException("This match waits for no opponent team");
        }
        TeamRosters.Roster team = rosters.find(match.teamId(Side.B))
                .orElseThrow(() -> new IllegalArgumentException("The opponent team no longer exists"));
        if (!team.isManagedBy(by)) {
            throw new NotOpponentManagerException();
        }
        return team;
    }
}
