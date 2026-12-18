package com.packsport.match.internal.web;

import com.packsport.account.CurrentPlayer;
import com.packsport.match.MatchValidatedException;
import com.packsport.match.TeamLooks;
import com.packsport.match.internal.model.Match;
import com.packsport.match.internal.service.NotScoreRepresentativeException;
import com.packsport.match.internal.service.ScoreContestService;
import com.packsport.player.PlayerDirectory;
import com.packsport.player.PlayerProfile;
import com.packsport.sport.InvalidScoreException;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;
import java.util.UUID;

/**
 * #297: contesting the score of a match against a team of the app. The opponent team opens the
 * contest with the real score, then each side answers in turn: accept, or propose another.
 */
@RestController
class ScoreContestController {

    private final ScoreContestService contests;
    private final PlayerDirectory players;
    private final TeamLooks looks;

    ScoreContestController(ScoreContestService contests, PlayerDirectory players, TeamLooks looks) {
        this.contests = contests;
        this.players = players;
        this.looks = looks;
    }

    /**
     * A contested score to answer; the score proposed and the deadline are in {@code match.scoreContest}.
     *
     * @param proposedByName who proposed the score
     */
    record ScoreContestToAnswerResponse(MatchResponse match, String proposedByName) {
    }

    /** The contested scores the logged-in player must answer, the first to end first. */
    @GetMapping("/api/me/score-contests")
    List<ScoreContestToAnswerResponse> toAnswer(@CurrentPlayer UUID playerId) {
        List<Match> found = contests.toAnswer(playerId);
        Map<UUID, PlayerProfile> authors =
                players.findProfiles(found.stream().map(Match::getScoreProposedBy).distinct().toList());
        return found.stream()
                .map(match -> {
                    PlayerProfile author = authors.get(match.getScoreProposedBy());
                    return new ScoreContestToAnswerResponse(MatchResponse.from(match, looks),
                            author == null ? null : author.displayName());
                })
                .toList();
    }

    /** The opponent team contests the score with the real one. */
    @PostMapping("/api/matches/{matchId}/score-contest")
    ResponseEntity<MatchResponse> contest(@CurrentPlayer UUID playerId, @PathVariable UUID matchId,
            @Valid @RequestBody RecordScoreRequest request) {
        return ResponseEntity.of(contests.contest(matchId, playerId, request.toCommand(playerId).score())
                .map(match -> MatchResponse.from(match, looks)));
    }

    /** The side that must answer proposes another score. */
    @PostMapping("/api/matches/{matchId}/score-contest/proposal")
    ResponseEntity<MatchResponse> propose(@CurrentPlayer UUID playerId, @PathVariable UUID matchId,
            @Valid @RequestBody RecordScoreRequest request) {
        return ResponseEntity.of(contests.propose(matchId, playerId, request.toCommand(playerId).score())
                .map(match -> MatchResponse.from(match, looks)));
    }

    /** #349: the opponent team says the score entered is right: it is the match's, for good. */
    @PostMapping("/api/matches/{matchId}/score-confirmation")
    ResponseEntity<MatchResponse> confirm(@CurrentPlayer UUID playerId, @PathVariable UUID matchId) {
        return ResponseEntity.of(contests.confirm(matchId, playerId).map(match -> MatchResponse.from(match, looks)));
    }

    /** The side that must answer accepts the score proposed: it is the match's, for good. */
    @PostMapping("/api/matches/{matchId}/score-contest/accept")
    ResponseEntity<MatchResponse> accept(@CurrentPlayer UUID playerId, @PathVariable UUID matchId) {
        return ResponseEntity.of(contests.accept(matchId, playerId).map(match -> MatchResponse.from(match, looks)));
    }

    @ExceptionHandler(NotScoreRepresentativeException.class)
    ProblemDetail handleNotRepresentative(NotScoreRepresentativeException ex) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.FORBIDDEN, ex.getMessage());
    }

    @ExceptionHandler(MatchValidatedException.class)
    ProblemDetail handleValidated(MatchValidatedException ex) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.CONFLICT, ex.getMessage());
    }

    /** Nothing to contest or answer, the same score, the other side's turn, an impossible score. */
    @ExceptionHandler({IllegalArgumentException.class, InvalidScoreException.class})
    ProblemDetail handleInvalid(RuntimeException ex) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST, ex.getMessage());
    }
}
