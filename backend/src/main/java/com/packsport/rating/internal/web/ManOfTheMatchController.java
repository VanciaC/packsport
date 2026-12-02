package com.packsport.rating.internal.web;

import com.packsport.account.CurrentPlayer;
import com.packsport.rating.internal.service.ManOfTheMatchBallot;
import com.packsport.rating.internal.service.ManOfTheMatchService;
import com.packsport.rating.internal.service.RatingClosedException;
import com.packsport.sport.Side;
import com.packsport.player.Sex;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;

/** The man of the match (US-25, #45), nested under the match like its ratings. */
@RestController
@RequestMapping("/api/matches/{matchId}/man-of-the-match")
class ManOfTheMatchController {

    private final ManOfTheMatchService service;

    ManOfTheMatchController(ManOfTheMatchService service) {
        this.service = service;
    }

    /** The vote as the logged-in player sees it: candidates with their stats and votes, their own vote. */
    @GetMapping
    ResponseEntity<BallotResponse> ballot(@CurrentPlayer UUID playerId, @PathVariable UUID matchId) {
        return ResponseEntity.of(service.ballot(matchId, playerId).map(BallotResponse::from));
    }

    /** {@code {"playerId": "…"}}: votes, or changes the vote, while it is open. */
    @PutMapping
    ResponseEntity<BallotResponse> vote(@CurrentPlayer UUID playerId, @PathVariable UUID matchId,
            @Valid @RequestBody VoteRequest request) {
        return ResponseEntity.of(service.vote(matchId, playerId, request.playerId()).map(BallotResponse::from));
    }

    /** Not a player of the match, oneself, not a candidate. */
    @ExceptionHandler(IllegalArgumentException.class)
    ProblemDetail handleInvalid(IllegalArgumentException ex) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST, ex.getMessage());
    }

    /** No score yet, or the vote is over. */
    @ExceptionHandler(RatingClosedException.class)
    ProblemDetail handleClosed(RatingClosedException ex) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.CONFLICT, ex.getMessage());
    }

    record VoteRequest(@NotNull UUID playerId) {
    }

    /**
     * @param winner  the winning side, null after a draw (every player is a candidate)
     * @param myVote  who the logged-in player voted for, null if nobody yet
     * @param leaders the men of the match so far (all of them on a tie)
     */
    record BallotResponse(UUID matchId, boolean open, Instant closesAt, Side winner, UUID myVote,
            List<CandidateResponse> candidates, List<UUID> leaders) {

        static BallotResponse from(ManOfTheMatchBallot ballot) {
            return new BallotResponse(ballot.matchId(), ballot.open(), ballot.closesAt(), ballot.winner(),
                    ballot.myVote(), ballot.candidates().stream()
                            .map(candidate -> new CandidateResponse(candidate.player().id(),
                                    candidate.player().displayName(), candidate.player().handle(),
                                    candidate.player().photoUrl(), candidate.side(), candidate.stats(), candidate.votes(),
                                    ballot.leaders().contains(candidate.player().id()),
                                    candidate.player().sex()))
                            .toList(),
                    ballot.leaders());
        }
    }

    /**
     * @param stats the candidate's stats in this match (goals, assists), empty if not entered
     * @param sex   null when not defined (#183): "Femme du match" for a woman
     */
    record CandidateResponse(UUID playerId, String displayName, String handle, String photoUrl, Side side,
            Map<String, Integer> stats, int votes, boolean leader, Sex sex) {
    }
}
