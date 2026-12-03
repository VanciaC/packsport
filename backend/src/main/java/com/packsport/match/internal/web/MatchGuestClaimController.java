package com.packsport.match.internal.web;

import com.packsport.account.CurrentPlayer;
import com.packsport.match.internal.service.MatchGuestClaimService;
import com.packsport.match.internal.service.NotMatchCreatorException;
import com.packsport.player.GuestClaimLink;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.UUID;

/** The creator of a match makes the link a guest of it uses to take back their profile (US-52). */
@RestController
class MatchGuestClaimController {

    private final MatchGuestClaimService guestClaims;

    MatchGuestClaimController(MatchGuestClaimService guestClaims) {
        this.guestClaims = guestClaims;
    }

    /**
     * A new link, valid 7 days, single use; the one made before stops working. The token is shown
     * this once: the app opens /claim/{token}.
     */
    @PostMapping("/api/matches/{matchId}/guests/{guestId}/claim-link")
    ResponseEntity<GuestClaimLink> claimLink(
            @CurrentPlayer UUID playerId, @PathVariable UUID matchId, @PathVariable UUID guestId) {
        return ResponseEntity.of(guestClaims.claimLink(matchId, guestId, playerId));
    }

    @ExceptionHandler(NotMatchCreatorException.class)
    ProblemDetail handleNotCreator(NotMatchCreatorException ex) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.FORBIDDEN, ex.getMessage());
    }

    /** Not a guest of the match. */
    @ExceptionHandler(IllegalArgumentException.class)
    ProblemDetail handleBadRequest(IllegalArgumentException ex) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST, ex.getMessage());
    }
}
