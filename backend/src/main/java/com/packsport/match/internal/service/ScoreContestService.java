package com.packsport.match.internal.service;

import com.packsport.match.TeamRosters;
import com.packsport.match.internal.model.Match;
import com.packsport.match.internal.repository.MatchRepository;
import com.packsport.sport.InvalidStatsException;
import com.packsport.sport.Score;
import com.packsport.sport.Side;
import com.packsport.sport.SportCatalog;
import com.packsport.sport.SportRules;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.EnumSet;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

/**
 * #297: the score of a match against a confirmed team of the app can be contested. The captain or
 * a manager of that team (side B) gives the real score; the creator (side A) accepts it or
 * proposes another, and so on in turn until both agree. Without an agreement within
 * {@link Match#CONTEST_DELAY}, the match is deleted: nobody can say what the score was.
 */
@Service
@Transactional(readOnly = true)
public class ScoreContestService {

    private final MatchRepository matches;
    private final TeamRosters rosters;
    private final SportCatalog sports;

    private final MatchNotices notices;

    ScoreContestService(MatchRepository matches, TeamRosters rosters, SportCatalog sports, MatchNotices notices) {
        this.notices = notices;
        this.matches = matches;
        this.rosters = rosters;
        this.sports = sports;
    }

    /** The contested scores the player must answer now, the first to end first. */
    public List<Match> toAnswer(UUID playerId) {
        Instant now = Instant.now();
        return matches.findContestsToAnswer(playerId, rosters.managedBy(playerId)).stream()
                .filter(match -> match.canAnswerContest(now))
                .toList();
    }

    /**
     * The matches whose score the player may contest for their team, or has contested, until they
     * are validated: a captain who did not play finds them in "Mes matchs" too.
     */
    public List<Match> followedBy(UUID playerId) {
        Instant now = Instant.now();
        return matches.findScoredAgainst(rosters.managedBy(playerId), now.minus(Match.VALIDATION_DELAY)).stream()
                .filter(match -> !match.isValidated(now))
                .toList();
    }

    /**
     * The opponent team contests the score with the real one.
     *
     * @return the match, or empty if no match has this id
     * @throws NotScoreRepresentativeException if the player does not captain or manage side B's team
     * @throws IllegalArgumentException        if the score can't be contested, or is the same
     * @throws com.packsport.sport.InvalidScoreException  if the score is not possible in the sport
     * @throws com.packsport.match.MatchValidatedException once the match is validated
     */
    @Transactional
    public Optional<Match> contest(UUID matchId, UUID by, Score real) {
        return matches.findById(matchId).map(match -> {
            requireRepresents(match, by, Side.B);
            rules(match).validate(real);
            match.contestScore(real, by, Instant.now());
            notices.contested(match, Side.B, by);
            return match;
        });
    }

    /**
     * The side that must answer proposes another score.
     *
     * @return the match, or empty if no match has this id
     * @throws NotScoreRepresentativeException if the player does not represent that side
     * @throws IllegalArgumentException        if no contest is open, or the score is the one proposed
     */
    @Transactional
    public Optional<Match> propose(UUID matchId, UUID by, Score other) {
        return matches.findById(matchId).map(match -> {
            Side side = answeringSide(match, by);
            rules(match).validate(other);
            match.proposeScore(other, by, side, Instant.now());
            notices.contested(match, side, by);
            return match;
        });
    }

    /**
     * The side that must answer accepts the score proposed, which becomes the match's.
     *
     * @return the match, or empty if no match has this id
     * @throws NotScoreRepresentativeException if the player does not represent that side
     * @throws IllegalArgumentException        if no contest is open
     */
    @Transactional
    public Optional<Match> accept(UUID matchId, UUID by) {
        return matches.findById(matchId).map(match -> {
            Side side = answeringSide(match, by);
            Set<Side> misfits = match.proposedScore()
                    .map(agreed -> sidesWhoseStatsDoNotFit(match, agreed))
                    .orElse(Set.of());
            match.acceptScore(side, misfits, Instant.now());
            return match;
        });
    }

    /**
     * #349: the opponent team says the score side A entered is right; it is final.
     *
     * @return the match, or empty if no match has this id
     * @throws NotScoreRepresentativeException if the player does not captain or manage side B's team
     * @throws IllegalArgumentException        if no answer is waited for
     * @throws com.packsport.match.MatchValidatedException once the match is validated
     */
    @Transactional
    public Optional<Match> confirm(UUID matchId, UUID by) {
        return matches.findById(matchId).map(match -> {
            requireRepresents(match, by, Side.B);
            match.confirmScore(Instant.now());
            return match;
        });
    }

    /** Deletes the matches whose contested score was not agreed on in time; how many there were. */
    @Transactional
    public int deleteWithoutAgreement() {
        List<Match> over = matches.findByScoreContestedAtLessThanEqual(Instant.now().minus(Match.CONTEST_DELAY));
        int deleted = 0;
        for (Match match : over) {
            if (match.teamId(Side.B) == null) {
                // The team was deleted meanwhile: nobody is left to disagree, the score stays.
                match.dropContest();
            } else {
                matches.delete(match);
                deleted++;
            }
        }
        // Written now: the database cascades to the players and the stats.
        matches.flush();
        return deleted;
    }

    private Side answeringSide(Match match, UUID by) {
        if (!match.isScoreContested()) {
            throw new IllegalArgumentException("The score of this match is not contested");
        }
        requireRepresents(match, by, match.scoreAnswerSide());
        return match.scoreAnswerSide();
    }

    /** Side A is the creator's, as for the validation; side B its team's captain and managers'. */
    private void requireRepresents(Match match, UUID by, Side side) {
        boolean represents = side == Side.A
                ? match.getCreatedBy().equals(by)
                : match.teamId(Side.B) != null && rosters.managedBy(by).contains(match.teamId(Side.B));
        if (!represents) {
            throw new NotScoreRepresentativeException(side);
        }
    }

    /** The goals and assists entered before may be too many for the score agreed on. */
    private Set<Side> sidesWhoseStatsDoNotFit(Match match, Score agreed) {
        SportRules rules = rules(match);
        Set<Side> misfits = EnumSet.noneOf(Side.class);
        match.statTotals().forEach((side, totals) -> {
            try {
                rules.validateStatTotals(agreed, Map.of(side, totals));
                match.statsByPlayer().forEach((player, stats) -> {
                    if (match.sideOf(player).filter(side::equals).isPresent()) {
                        rules.validatePlayerStats(agreed, side, stats);
                    }
                });
            } catch (InvalidStatsException ex) {
                misfits.add(side);
            }
        });
        return misfits;
    }

    private SportRules rules(Match match) {
        return sports.rulesFor(match.getSportCode());
    }
}
