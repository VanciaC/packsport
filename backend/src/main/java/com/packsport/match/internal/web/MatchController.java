package com.packsport.match.internal.web;

import com.packsport.match.internal.model.Match;
import com.packsport.match.internal.service.MatchService;
import com.packsport.match.internal.service.UnknownPlayersException;
import com.packsport.sport.InvalidScoreException;
import com.packsport.sport.UnknownSportException;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

import java.net.URI;
import java.util.UUID;

@RestController
@RequestMapping("/api/matches")
class MatchController {

    private final MatchService matchService;

    MatchController(MatchService matchService) {
        this.matchService = matchService;
    }

    /** Creates a pickup match: players chosen directly, no team (US-19). */
    @PostMapping
    ResponseEntity<MatchResponse> create(@Valid @RequestBody CreatePickupMatchRequest request) {
        Match match = matchService.createPickup(request.toCommand());
        URI location = ServletUriComponentsBuilder.fromCurrentRequest()
                .path("/{id}")
                .buildAndExpand(match.getId())
                .toUri();
        return ResponseEntity.created(location).body(MatchResponse.from(match));
    }

    @GetMapping("/{id}")
    ResponseEntity<MatchResponse> get(@PathVariable UUID id) {
        return ResponseEntity.of(matchService.findById(id).map(MatchResponse::from));
    }

    /** Enters or replaces the final score (US-15). PUT: sending the same score twice changes nothing. */
    @PutMapping("/{id}/score")
    ResponseEntity<MatchResponse> recordScore(@PathVariable UUID id, @Valid @RequestBody RecordScoreRequest request) {
        return ResponseEntity.of(matchService.recordScore(id, request.toCommand()).map(MatchResponse::from));
    }

    /** Match rules (side sizes, duplicates...), unknown sport or players, impossible score: the request is wrong. */
    @ExceptionHandler({IllegalArgumentException.class, UnknownSportException.class, InvalidScoreException.class})
    ProblemDetail handleInvalidMatch(RuntimeException ex) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST, ex.getMessage());
    }

    @ExceptionHandler(UnknownPlayersException.class)
    ProblemDetail handleUnknownPlayers(UnknownPlayersException ex) {
        ProblemDetail problem = ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST, ex.getMessage());
        problem.setProperty("unknownPlayerIds", ex.getPlayerIds());
        return problem;
    }
}
