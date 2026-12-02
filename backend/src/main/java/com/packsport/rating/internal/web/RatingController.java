package com.packsport.rating.internal.web;

import com.packsport.account.CurrentPlayer;
import com.packsport.rating.internal.service.RatingClosedException;
import com.packsport.rating.internal.service.RatingService;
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
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.UUID;

/** Ratings of a match, nested under the match URL; the rating module owns them. */
@RestController
@RequestMapping("/api/matches/{matchId}/ratings")
class RatingController {

    private final RatingService ratingService;

    RatingController(RatingService ratingService) {
        this.ratingService = ratingService;
    }

    /**
     * Rates a teammate or an opponent (US-20), or replaces the rating already sent.
     * PUT: the URL names the rated player, and sending the same values twice changes nothing.
     */
    @PutMapping("/{playerId}")
    ResponseEntity<RatingResponse> rate(
            @CurrentPlayer UUID raterId,
            @PathVariable UUID matchId,
            @PathVariable UUID playerId,
            @Valid @RequestBody RatePlayerRequest request) {
        return ResponseEntity.of(ratingService.rate(matchId, raterId, playerId, request.scores(), request.signed())
                .map(RatingResponse::from));
    }

    /**
     * "Pas assez vu" (US-21): the logged-in player does not rate this player in this match, and a
     * rating already sent is withdrawn. PUT: skipping twice changes nothing. Rating the player
     * later takes the skip back.
     */
    @PutMapping("/{playerId}/skip")
    ResponseEntity<Void> skip(
            @CurrentPlayer UUID raterId, @PathVariable UUID matchId, @PathVariable UUID playerId) {
        return ratingService.skip(matchId, raterId, playerId).isPresent()
                ? ResponseEntity.noContent().build()
                : ResponseEntity.notFound().build();
    }

    /** The ratings the logged-in player gave in this match, and until when they can change them. */
    @GetMapping("/mine")
    ResponseEntity<GivenRatingsResponse> mine(@CurrentPlayer UUID raterId, @PathVariable UUID matchId) {
        return ResponseEntity.of(ratingService.findGiven(matchId, raterId).map(GivenRatingsResponse::from));
    }

    /** Attendance, self-rating, unknown or missing category, value outside 1-10. */
    @ExceptionHandler({IllegalArgumentException.class, UnknownSportException.class})
    ProblemDetail handleInvalidRating(RuntimeException ex) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST, ex.getMessage());
    }

    /** Right request, wrong moment: no score yet, or the window is over. */
    @ExceptionHandler(RatingClosedException.class)
    ProblemDetail handleClosed(RatingClosedException ex) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.CONFLICT, ex.getMessage());
    }
}
