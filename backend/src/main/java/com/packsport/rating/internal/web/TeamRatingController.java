package com.packsport.rating.internal.web;

import com.packsport.account.CurrentPlayer;
import com.packsport.rating.internal.service.RatingClosedException;
import com.packsport.rating.internal.service.TeamRatingService;
import com.packsport.rating.internal.web.TeamRatingResponses.MatchTeamRatingsResponse;
import com.packsport.rating.internal.web.TeamRatingResponses.TeamRatingSummaryResponse;
import com.packsport.sport.Side;
import com.packsport.sport.UnknownSportException;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

import java.util.UUID;

/** The collective performance of a side (US-55): rated by its players and their opponents. */
@RestController
class TeamRatingController {

    private final TeamRatingService teamRatings;

    TeamRatingController(TeamRatingService teamRatings) {
        this.teamRatings = teamRatings;
    }

    /** Both sides' collective ratings, and what you gave each. */
    @GetMapping("/api/matches/{matchId}/team-ratings")
    ResponseEntity<MatchTeamRatingsResponse> ofMatch(@CurrentPlayer UUID playerId, @PathVariable UUID matchId) {
        return ResponseEntity.of(teamRatings.forMatch(matchId, playerId).map(MatchTeamRatingsResponse::from));
    }

    /** Rates side A or B, yours or the other one; sending again replaces it. Answers the match's ratings. */
    @PutMapping("/api/matches/{matchId}/team-ratings/{side}")
    ResponseEntity<MatchTeamRatingsResponse> rate(
            @CurrentPlayer UUID playerId,
            @PathVariable UUID matchId,
            @PathVariable Side side,
            @Valid @RequestBody RateTeamRequest request) {
        return ResponseEntity.of(teamRatings.rate(matchId, playerId, side, request.scores())
                .flatMap(rating -> teamRatings.forMatch(matchId, playerId))
                .map(MatchTeamRatingsResponse::from));
    }

    /** A team's collective ratings over the matches it played as a side (US-53). */
    @GetMapping("/api/teams/{teamId}/team-ratings")
    TeamRatingSummaryResponse ofTeam(@PathVariable UUID teamId) {
        return TeamRatingSummaryResponse.from(teamRatings.forTeam(teamId));
    }

    /** Did not attend, a guest, unknown or missing criterion, off the scale. */
    @ExceptionHandler({IllegalArgumentException.class, UnknownSportException.class})
    ProblemDetail handleInvalid(RuntimeException ex) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST, ex.getMessage());
    }

    /** No score yet, or the 72 hours are over. */
    @ExceptionHandler(RatingClosedException.class)
    ProblemDetail handleClosed(RatingClosedException ex) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.CONFLICT, ex.getMessage());
    }
}
