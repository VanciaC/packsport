package com.packsport.account.internal.web;

import com.packsport.account.CurrentPlayer;
import com.packsport.player.GuestMergeConflictException;
import com.packsport.player.InvalidGuestClaimException;
import com.packsport.player.PlayerDirectory;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.UUID;

/**
 * A registered player takes back a guest's profile through its link (US-52): the guest's
 * matches, stats and ratings move to their account, and the guest disappears. Here and not in
 * the player module: "me" is the logged-in account, which this module knows.
 */
@RestController
class MyGuestClaimController {

    private final PlayerDirectory players;

    MyGuestClaimController(PlayerDirectory players) {
        this.players = players;
    }

    /**
     * 204 once merged. 404 if the link no longer works; 409 if the guest and the player played
     * the same match ({@code sharedMatches}: when those matches took place), nothing changed.
     */
    @PostMapping("/api/me/guest-claims/{token}")
    ResponseEntity<Void> merge(@CurrentPlayer UUID playerId, @PathVariable String token) {
        players.mergeGuest(token, playerId);
        return ResponseEntity.noContent().build();
    }

    @ExceptionHandler(InvalidGuestClaimException.class)
    ProblemDetail handleInvalid(InvalidGuestClaimException ex) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.NOT_FOUND, ex.getMessage());
    }

    @ExceptionHandler(GuestMergeConflictException.class)
    ProblemDetail handleConflict(GuestMergeConflictException ex) {
        ProblemDetail problem = ProblemDetail.forStatusAndDetail(HttpStatus.CONFLICT, ex.getMessage());
        problem.setProperty("sharedMatches", ex.getSharedMatches());
        return problem;
    }

    @ExceptionHandler(IllegalArgumentException.class)
    ProblemDetail handleBadRequest(IllegalArgumentException ex) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST, ex.getMessage());
    }
}
