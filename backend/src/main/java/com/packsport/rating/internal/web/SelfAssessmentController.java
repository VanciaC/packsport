package com.packsport.rating.internal.web;

import com.packsport.account.CurrentPlayer;
import com.packsport.rating.internal.model.SelfAssessment;
import com.packsport.rating.internal.service.SelfAssessmentService;
import com.packsport.sport.UnknownSportException;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

/** The logged-in player's self-assessments (US-04), under /api/me like the rest of "my" data. */
@RestController
@RequestMapping("/api/me/self-assessments")
class SelfAssessmentController {

    private final SelfAssessmentService service;

    SelfAssessmentController(SelfAssessmentService service) {
        this.service = service;
    }

    /** Records a new self-assessment. POST, not PUT: each one is kept for the history. */
    @PostMapping
    ResponseEntity<SelfAssessmentResponse> assess(
            @CurrentPlayer UUID playerId, @Valid @RequestBody SelfAssessmentRequest request) {
        SelfAssessment assessment = service.assess(playerId, request.sportCode(), request.scores(), request.comment());
        return ResponseEntity.status(HttpStatus.CREATED).body(SelfAssessmentResponse.from(assessment));
    }

    /**
     * History in one sport, newest first. An empty list right after sign-up tells the app
     * to send the player to the self-assessment screen (US-01).
     */
    @GetMapping
    List<SelfAssessmentResponse> history(@CurrentPlayer UUID playerId, @RequestParam String sportCode) {
        return service.history(playerId, sportCode).stream().map(SelfAssessmentResponse::from).toList();
    }

    /** Guest, unknown sport, unknown or missing category, value outside 1-10, comment too long. */
    @ExceptionHandler({IllegalArgumentException.class, UnknownSportException.class})
    ProblemDetail handleInvalid(RuntimeException ex) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST, ex.getMessage());
    }
}
