package com.packsport.friend.internal.web;

import com.packsport.account.CurrentPlayer;
import com.packsport.friend.FriendStatus;
import com.packsport.friend.internal.service.FriendService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.UUID;

/** The logged-in player's friends (#86). */
@RestController
@RequestMapping("/api/me/friends")
class FriendController {

    private final FriendService friendService;

    FriendController(FriendService friendService) {
        this.friendService = friendService;
    }

    /** @param status where the two players stand, after the call */
    record FriendStatusResponse(UUID playerId, FriendStatus status) {
    }

    @GetMapping
    FriendsResponse list(@CurrentPlayer UUID playerId) {
        return FriendsResponse.from(friendService.list(playerId));
    }

    /**
     * Asks a player to be friends, or accepts their request if they asked first. PUT: asking twice
     * changes nothing.
     */
    @PutMapping("/{otherId}")
    FriendStatusResponse request(@CurrentPlayer UUID playerId, @PathVariable UUID otherId) {
        return new FriendStatusResponse(otherId, friendService.request(playerId, otherId));
    }

    /** #357: you saw that your requests were accepted: {@code newlyAccepted} is empty again. */
    @PostMapping("/acceptances/seen")
    ResponseEntity<Void> markAcceptancesSeen(@CurrentPlayer UUID playerId) {
        friendService.markAcceptancesSeen(playerId);
        return ResponseEntity.noContent().build();
    }

    /** Declines a request, cancels one sent, or ends a friendship. */
    @DeleteMapping("/{otherId}")
    ResponseEntity<Void> remove(@CurrentPlayer UUID playerId, @PathVariable UUID otherId) {
        return friendService.remove(playerId, otherId)
                ? ResponseEntity.noContent().build()
                : ResponseEntity.notFound().build();
    }

    /** Unknown player, a guest, oneself. */
    @ExceptionHandler(IllegalArgumentException.class)
    ProblemDetail handleInvalid(IllegalArgumentException ex) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST, ex.getMessage());
    }
}
