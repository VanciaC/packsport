package com.packsport.match.internal.web;

import com.packsport.match.TeamLooks;
import com.packsport.account.CurrentPlayer;
import com.packsport.match.internal.service.LineupClosedException;
import com.packsport.match.internal.service.MatchLineupService;
import com.packsport.match.internal.service.NotSideManagerException;
import com.packsport.sport.Side;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

import java.util.UUID;

/** The manager of a side edits its line-up until kickoff (#210): add a guest, take a player out. */
@RestController
class MatchLineupController {

    private final MatchLineupService lineups;
    private final TeamLooks looks;

    MatchLineupController(MatchLineupService lineups, TeamLooks looks) {
        this.lineups = lineups;
        this.looks = looks;
    }

    /** Adds a guest (a player without the app) to side A or B. Answers the match. */
    @PostMapping("/api/matches/{matchId}/sides/{side}/guests")
    ResponseEntity<MatchResponse> addGuestToSide(
            @CurrentPlayer UUID playerId,
            @PathVariable UUID matchId,
            @PathVariable Side side,
            @Valid @RequestBody AddMatchGuestRequest request) {
        return ResponseEntity.of(lineups.addGuest(matchId, side, request.name(), playerId).map(match -> MatchResponse.from(match, looks)));
    }

    /** Takes a player out of the match, someone who won't come. Answers the match. */
    @DeleteMapping("/api/matches/{matchId}/players/{playerId}")
    ResponseEntity<MatchResponse> removePlayerFromMatch(
            @CurrentPlayer UUID byId, @PathVariable UUID matchId, @PathVariable UUID playerId) {
        return ResponseEntity.of(lineups.removePlayer(matchId, playerId, byId).map(match -> MatchResponse.from(match, looks)));
    }

    /** Blank or too long name, side full, player not in the match, the side's referent. */
    @ExceptionHandler(IllegalArgumentException.class)
    ProblemDetail handleInvalid(IllegalArgumentException ex) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST, ex.getMessage());
    }

    @ExceptionHandler(NotSideManagerException.class)
    ProblemDetail handleNotManager(NotSideManagerException ex) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.FORBIDDEN, ex.getMessage());
    }

    /** The match has kicked off: too late. */
    @ExceptionHandler(LineupClosedException.class)
    ProblemDetail handleClosed(LineupClosedException ex) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.CONFLICT, ex.getMessage());
    }
}
