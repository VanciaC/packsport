package com.packsport.account.internal.web;

import com.packsport.account.CurrentPlayer;
import com.packsport.player.HandleTakenException;
import com.packsport.player.PlayerDirectory;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

import java.util.UUID;

/** The logged-in player's nickname, real name and tag (US-03, #20). */
@RestController
class MyIdentityController {

    private final PlayerDirectory players;

    MyIdentityController(PlayerDirectory players) {
        this.players = players;
    }

    /**
     * {@code {"nickname": "Zizou", "fullName": "Zinedine Zidane", "tag": "K7Q"}}: the same rules
     * as at sign-up (a nickname or a name, a tag of 3 letters or digits), and a handle no other
     * player has. 400 if a rule is broken, 409 if the handle is taken.
     */
    @PutMapping("/api/me/identity")
    ResponseEntity<IdentityResponse> changeIdentity(@CurrentPlayer UUID playerId,
            @RequestBody IdentityRequest request) {
        return ResponseEntity.of(players.changeIdentity(playerId, request.nickname(), request.fullName(),
                request.tag()).map(IdentityResponse::new));
    }

    @ExceptionHandler(IllegalArgumentException.class)
    ProblemDetail handleInvalid(IllegalArgumentException ex) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST, ex.getMessage());
    }

    @ExceptionHandler(HandleTakenException.class)
    ProblemDetail handleTaken(HandleTakenException ex) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.CONFLICT, ex.getMessage());
    }

    /** @param nickname or {@code fullName} may be null or blank, not both */
    record IdentityRequest(String nickname, String fullName, String tag) {
    }

    /** @param handle the new handle, e.g. {@code Zizou#K7Q} */
    record IdentityResponse(String handle) {
    }
}
