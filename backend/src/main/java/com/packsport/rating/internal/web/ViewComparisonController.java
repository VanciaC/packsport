package com.packsport.rating.internal.web;

import com.packsport.account.CurrentPlayer;
import com.packsport.rating.internal.service.ViewComparisonService;
import com.packsport.sport.UnknownSportException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.UUID;

/**
 * The logged-in player's view of themselves against the others' (US-30). Under /api/me:
 * a self-assessment is personal, other players don't see it.
 */
@RestController
class ViewComparisonController {

    private final ViewComparisonService comparisons;

    ViewComparisonController(ViewComparisonService comparisons) {
        this.comparisons = comparisons;
    }

    @GetMapping("/api/me/card/comparison")
    ResponseEntity<ViewComparisonResponse> compare(@CurrentPlayer UUID playerId, @RequestParam String sportCode) {
        return ResponseEntity.of(comparisons.compare(playerId, sportCode).map(ViewComparisonResponse::from));
    }

    @ExceptionHandler(UnknownSportException.class)
    ProblemDetail handleUnknownSport(UnknownSportException ex) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST, ex.getMessage());
    }
}
