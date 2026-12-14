package com.packsport.account.internal.web;

import com.packsport.account.CurrentPlayer;
import com.packsport.player.InvalidAtoutException;
import com.packsport.player.InvalidPositionException;
import com.packsport.player.PlayerDirectory;
import com.packsport.player.Sex;
import com.packsport.player.SexAlreadySetException;
import com.packsport.player.StrongFoot;
import com.packsport.sport.UnknownSportException;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

import java.util.UUID;

/**
 * How the logged-in player plays (US-03, #20): strong foot and favourite position per sport,
 * and the atout of their card (US-56, #102).
 * The app saves each choice as soon as it is tapped; GET /api/me reads them back.
 */
@RestController
class MyPlayingProfileController {

    private final PlayerDirectory players;

    MyPlayingProfileController(PlayerDirectory players) {
        this.players = players;
    }

    /** {@code {"strongFoot": "LEFT"}}: RIGHT, LEFT or BOTH; null removes it. */
    @PutMapping("/api/me/strong-foot")
    ResponseEntity<Void> changeStrongFoot(@CurrentPlayer UUID playerId, @RequestBody StrongFootRequest request) {
        return noContentOrNotFound(players.changeStrongFoot(playerId, request.strongFoot()));
    }

    /**
     * {@code {"sex": "WOMAN"}}: MAN or WOMAN, once (#183). Sending the value already set again
     * changes nothing; another value is refused with a 409.
     */
    @PutMapping("/api/me/sex")
    ResponseEntity<Void> declareSex(@CurrentPlayer UUID playerId, @Valid @RequestBody SexRequest request) {
        return noContentOrNotFound(players.declareSex(playerId, request.sex()));
    }

    /** {@code {"positionCode": "MIDFIELDER"}}: one of the sport's positions (GET /api/sports). */
    @PutMapping("/api/me/positions/{sportCode}")
    ResponseEntity<Void> changePosition(@CurrentPlayer UUID playerId, @PathVariable String sportCode,
            @RequestBody PositionRequest request) {
        if (request.positionCode() == null || request.positionCode().isBlank()) {
            throw new InvalidPositionException(sportCode, request.positionCode());
        }
        return noContentOrNotFound(players.changePosition(playerId, sportCode, request.positionCode()));
    }

    @DeleteMapping("/api/me/positions/{sportCode}")
    ResponseEntity<Void> removePosition(@CurrentPlayer UUID playerId, @PathVariable String sportCode) {
        return noContentOrNotFound(players.changePosition(playerId, sportCode, null));
    }

    /**
     * {@code {"showPosition": true, "showStrongFoot": false, "showAtout": true}}: what the card
     * shows. Hiding something keeps the choice.
     */
    @PutMapping("/api/me/card-display")
    ResponseEntity<Void> changeCardDisplay(@CurrentPlayer UUID playerId,
            @Valid @RequestBody CardDisplayRequest request) {
        return noContentOrNotFound(
                players.changeCardDisplay(playerId, request.showPosition(), request.showStrongFoot(),
                        request.showAtout(), request.showManOfTheMatch()));
    }

    /**
     * {@code {"atoutCode": "WALL"}}: one of the sport's atouts (GET /api/sports) the player unlocked, or
     * a badge they unlocked as the title of their card, {@code {"atoutCode": "badge:PEAK"}} (#307).
     */
    @PutMapping("/api/me/atouts/{sportCode}")
    ResponseEntity<Void> changeAtout(@CurrentPlayer UUID playerId, @PathVariable String sportCode,
            @RequestBody AtoutRequest request) {
        if (request.atoutCode() == null || request.atoutCode().isBlank()) {
            throw new InvalidAtoutException("An atoutCode is required");
        }
        return noContentOrNotFound(players.changeAtout(playerId, sportCode, request.atoutCode()));
    }

    @DeleteMapping("/api/me/atouts/{sportCode}")
    ResponseEntity<Void> removeAtout(@CurrentPlayer UUID playerId, @PathVariable String sportCode) {
        return noContentOrNotFound(players.changeAtout(playerId, sportCode, null));
    }

    @ExceptionHandler({UnknownSportException.class, InvalidPositionException.class, InvalidAtoutException.class})
    ProblemDetail handleInvalid(RuntimeException ex) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST, ex.getMessage());
    }

    @ExceptionHandler(SexAlreadySetException.class)
    ProblemDetail handleSexAlreadySet(SexAlreadySetException ex) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.CONFLICT, ex.getMessage());
    }

    private static ResponseEntity<Void> noContentOrNotFound(boolean found) {
        return found ? ResponseEntity.noContent().build() : ResponseEntity.notFound().build();
    }

    record StrongFootRequest(StrongFoot strongFoot) {
    }

    record PositionRequest(String positionCode) {
    }

    record SexRequest(@NotNull Sex sex) {
    }

    /** @param showManOfTheMatch optional (US-25): left out, the choice stays as it is */
    record CardDisplayRequest(@NotNull Boolean showPosition, @NotNull Boolean showStrongFoot,
            @NotNull Boolean showAtout, Boolean showManOfTheMatch) {
    }

    record AtoutRequest(String atoutCode) {
    }
}
